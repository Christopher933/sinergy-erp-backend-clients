import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import JSZip from 'jszip';
import { DataSource } from 'typeorm';
import { SatConnection } from '../../../entities/general-ledger/sat-connection.entity';
import { SatDownload, SatDownloadKind } from '../../../entities/general-ledger/sat-download.entity';
import { FinkokEncryptionService } from '../../electronic-invoicing/services/finkok-encryption.service';
import type { SatConnectionDto } from '../dto/general-ledger.dto';
import { openCredential, SatCredential } from '../utils/sat-credential.util';
import { addDays, CANCELLED_DAYS, nextRange, queryWindow, satToday, splitRange } from '../utils/sat-periods.util';
import { LedgerSetupService } from './ledger-setup.service';
import { ReceivedInvoicesService } from './received-invoices.service';
import { SatClientService, SatCredentialError } from './sat-client.service';

const MAX_OPEN = 3;
const MAX_ATTEMPTS = 6;
/** El SAT guarda una solicitud lista 72 horas. */
const EXPIRES_MS = 72 * 3600_000;

export interface SatConnectionView {
  rfc_expires_on: string;
  since: string;
  /** Último día que ya se trajo completo. */
  updated_to: string | null;
  auto_draft: boolean;
  status: 'active' | 'rejected';
  last_sync_at: Date | null;
  last_error: string | null;
  /** Solicitudes que el SAT sigue preparando. */
  waiting: number;
  failed: Array<{ id: string; from_date: string; to_date: string; message: string | null }>;
}

/** Trae del SAT las facturas recibidas de cada razón social conectada: pide, espera, baja y guarda. */
@Injectable()
export class SatSyncService {
  private readonly logger = new Logger(SatSyncService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly setup: LedgerSetupService,
    private readonly client: SatClientService,
    private readonly received: ReceivedInvoicesService,
    private readonly cipher: FinkokEncryptionService,
  ) {}

  @Cron('0 */10 * * * *')
  async tick(): Promise<void> {
    try {
      const list = await this.connections.find({ where: { status: 'active' }, select: ['id'] });
      for (const { id } of list) await this.advance(id);
    } catch (error) {
      this.logger.warn(`Descarga del SAT: ${(error as Error).message}`);
    }
  }

  async view(tenantId: string, fiscalId: string): Promise<SatConnectionView | null> {
    const connection = await this.connections.findOneBy({ tenant_id: tenantId, fiscal_configuration_id: fiscalId });
    if (!connection) return null;
    const downloads = await this.downloads.find({
      where: { connection_id: connection.id, kind: 'invoices' },
      order: { from_date: 'ASC' },
    });
    const open = downloads.filter((row) => row.status === 'open');
    const failed = downloads.filter((row) => row.status === 'failed');
    const first = [...open, ...failed].map((row) => row.from_date).sort()[0];
    const updated = first ? addDays(first, -1) : connection.requested_to;
    return {
      rfc_expires_on: connection.expires_on,
      since: connection.since,
      updated_to: updated && updated >= connection.since ? updated : null,
      auto_draft: Boolean(connection.auto_draft),
      status: connection.status,
      last_sync_at: connection.last_sync_at,
      last_error: connection.last_error,
      waiting: open.length,
      failed: failed.map(({ id, from_date, to_date, message }) => ({ id, from_date, to_date, message })),
    };
  }

  /** Guarda la e.firma cifrada. Antes comprueba que abra, que sea de la empresa y que el SAT la acepte. */
  async connect(
    tenantId: string,
    userId: string,
    dto: SatConnectionDto,
    files: { certificate?: Buffer; private_key?: Buffer },
  ): Promise<SatConnectionView> {
    const fiscal = await this.setup.assertFiscal(tenantId, dto.fiscal_configuration_id);
    if (!files.certificate || !files.private_key) throw new BadRequestException('Elige el archivo .cer y el archivo .key');
    const today = satToday();
    if (dto.since >= today) throw new BadRequestException('Elige un día anterior a hoy');
    if (dto.since < addDays(today, -365 * 5)) throw new BadRequestException('El SAT solo entrega los últimos cinco años');
    let credential: SatCredential;
    try {
      credential = openCredential(files.certificate, files.private_key, dto.password);
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
    if (credential.rfc !== fiscal.rfc.trim().toUpperCase()) {
      throw new BadRequestException(`La e.firma es de ${credential.rfc} y la empresa es ${fiscal.rfc}`);
    }
    if (credential.expires_on < today) throw new BadRequestException(`La e.firma venció el ${credential.expires_on}`);
    try {
      await this.client.authenticate(credential);
    } catch (error) {
      if (error instanceof SatCredentialError) throw new BadRequestException(error.message);
      // El servicio del SAT se cae seguido: se guarda y se intenta en la siguiente vuelta.
      this.logger.warn(`No se pudo probar la e.firma: ${(error as Error).message}`);
    }

    const key = this.cipher.encrypt(files.private_key.toString('base64'));
    const password = this.cipher.encrypt(dto.password);
    const current = await this.connections.findOneBy({ fiscal_configuration_id: dto.fiscal_configuration_id });
    const saved = await this.connections.save({
      id: current?.id,
      tenant_id: tenantId,
      fiscal_configuration_id: dto.fiscal_configuration_id,
      certificate: credential.base64,
      private_key_encrypted: key.encryptedValue,
      private_key_iv: key.iv,
      password_encrypted: password.encryptedValue,
      password_iv: password.iv,
      expires_on: credential.expires_on,
      since: dto.since,
      // Al pedir días más viejos se empieza de nuevo; lo ya guardado no se duplica.
      requested_to: current && dto.since >= current.since ? current.requested_to : null,
      auto_draft: dto.auto_draft,
      status: 'active',
      last_error: null,
      created_by: userId,
    });
    this.start(saved.id);
    return (await this.view(tenantId, dto.fiscal_configuration_id))!;
  }

  async setOptions(tenantId: string, fiscalId: string, autoDraft: boolean): Promise<void> {
    const connection = await this.find(tenantId, fiscalId);
    await this.connections.update(connection.id, { auto_draft: autoDraft });
  }

  /** Borra la e.firma guardada. Las facturas ya bajadas se quedan. */
  async disconnect(tenantId: string, fiscalId: string): Promise<void> {
    const connection = await this.find(tenantId, fiscalId);
    await this.downloads.delete({ connection_id: connection.id });
    await this.connections.delete(connection.id);
  }

  /** «Buscar ahora»: reintenta también lo que había fallado. */
  async syncNow(tenantId: string, fiscalId: string): Promise<SatConnectionView> {
    const connection = await this.find(tenantId, fiscalId);
    await this.connections.update(connection.id, { status: 'active', last_error: null });
    await this.downloads.update(
      { connection_id: connection.id, status: 'failed' },
      { status: 'open', sat_id: null, message: null },
    );
    this.start(connection.id);
    return (await this.view(tenantId, fiscalId))!;
  }

  /** No se espera al SAT dentro de la petición de la persona. */
  private start(id: string): void {
    this.advance(id).catch((error) => this.logger.warn(`Descarga del SAT: ${(error as Error).message}`));
  }

  async advance(id: string): Promise<void> {
    const runner = this.dataSource.createQueryRunner();
    await runner.connect();
    try {
      const [lock] = await runner.query('SELECT GET_LOCK(?, 0) AS ok', [`sat-sync:${id}`]);
      if (Number(lock.ok) !== 1) return;
      try {
        await this.run(id);
      } finally {
        await runner.query('SELECT RELEASE_LOCK(?)', [`sat-sync:${id}`]);
      }
    } finally {
      await runner.release();
    }
  }

  private async run(id: string): Promise<void> {
    const connection = await this.connections
      .createQueryBuilder('connection')
      .addSelect([
        'connection.private_key_encrypted',
        'connection.private_key_iv',
        'connection.password_encrypted',
        'connection.password_iv',
      ])
      .where('connection.id = :id', { id })
      .getOne();
    if (!connection) return;
    const today = satToday();
    try {
      if (connection.expires_on < today) throw new SatCredentialError('La e.firma venció. Sube la nueva para seguir');
      await this.plan(connection, today);
      const open = await this.downloads.find({
        where: { connection_id: id, status: 'open' },
        order: { from_date: 'ASC' },
        take: MAX_OPEN * 2,
      });
      if (!open.length) return;
      const credential = openCredential(
        Buffer.from(connection.certificate, 'base64'),
        Buffer.from(this.cipher.decrypt(connection.private_key_encrypted, connection.private_key_iv), 'base64'),
        this.cipher.decrypt(connection.password_encrypted, connection.password_iv),
      );
      const token = await this.client.authenticate(credential);
      let stored = 0;
      for (const download of open) stored += await this.process(connection, credential, token, download);
      await this.connections.update(id, { last_sync_at: new Date(), last_error: null });
      if (stored && connection.auto_draft) await this.received.autoDraft(connection, today);
    } catch (error) {
      const rejected = error instanceof SatCredentialError;
      this.logger.warn(`Descarga del SAT ${connection.fiscal_configuration_id}: ${(error as Error).message}`);
      await this.connections.update(id, {
        status: rejected ? 'rejected' : 'active',
        last_error: rejected ? error.message : 'El SAT no respondió. Se vuelve a intentar solo en unos minutos',
      });
    }
  }

  /** Agrega lo que falta por pedir: facturas mes por mes y, ya al día, la lista de canceladas una vez por día. */
  private async plan(connection: SatConnection, today: string): Promise<void> {
    let open = await this.downloads.countBy({ connection_id: connection.id, status: 'open', kind: 'invoices' });
    while (open < MAX_OPEN) {
      const range = nextRange(connection.since, connection.requested_to, today);
      if (!range) break;
      await this.add(connection.id, 'invoices', range.from, range.to);
      connection.requested_to = range.to;
      await this.connections.update(connection.id, { requested_to: range.to });
      open++;
    }
    if (open) return;
    const to = addDays(today, -1);
    const asked = await this.downloads.existsBy({ connection_id: connection.id, kind: 'cancelled', to_date: to });
    if (asked) return;
    const from = addDays(today, -CANCELLED_DAYS);
    // Las listas de cancelación de otros días ya no sirven.
    await this.downloads.delete({ connection_id: connection.id, kind: 'cancelled' });
    await this.add(connection.id, 'cancelled', from < connection.since ? connection.since : from, to);
  }

  private add(connectionId: string, kind: SatDownloadKind, from: string, to: string): Promise<SatDownload> {
    return this.downloads.save(
      this.downloads.create({ connection_id: connectionId, kind, from_date: from, to_date: to, status: 'open' }),
    );
  }

  /** Avanza una solicitud. Devuelve cuántas facturas guardó. */
  private async process(
    connection: SatConnection,
    credential: SatCredential,
    token: string,
    download: SatDownload,
  ): Promise<number> {
    if (!download.sat_id) {
      const window = queryWindow(download.from_date, download.to_date, download.attempts);
      const result = await this.client.request(credential, token, { kind: download.kind, ...window });
      if (result.code !== '5000' || !result.id) return this.retry(download, result.message || 'El SAT no aceptó la solicitud');
      await this.downloads.update(download.id, { sat_id: result.id, requested_at: new Date(), message: null });
      return 0;
    }

    const result = await this.client.verify(credential, token, download.sat_id);
    // 5004: no hubo facturas en esos días.
    if (result.state_code === '5004' || (result.state === 3 && !result.packages.length)) {
      await this.downloads.update(download.id, { status: 'done' });
      return 0;
    }
    if (result.state_code === '5003') return this.split(connection.id, download);
    if (result.state === 3) return this.save(connection, credential, token, download, result.packages);
    const age = Date.now() - new Date(download.requested_at ?? 0).getTime();
    if (result.state > 3 || age > EXPIRES_MS) return this.retry(download, result.message || 'El SAT no terminó la solicitud');
    return 0;
  }

  private async save(
    connection: SatConnection,
    credential: SatCredential,
    token: string,
    download: SatDownload,
    packages: string[],
  ): Promise<number> {
    const saved = [...(download.saved_packages ?? [])];
    let count = 0;
    for (const packageId of packages.filter((item) => !saved.includes(item))) {
      const zip = await JSZip.loadAsync(await this.client.package(credential, token, packageId));
      const files = Object.values(zip.files).filter((file) => !file.dir);
      if (download.kind === 'cancelled') {
        for (const file of files) await this.received.markCancelled(connection, (await file.async('string')).split(/\r?\n/));
      } else {
        const names = files.filter((file) => /\.xml$/i.test(file.name));
        // De 200 en 200 para no tener todo el paquete en memoria.
        for (let index = 0; index < names.length; index += 200) {
          const xmls = await Promise.all(names.slice(index, index + 200).map((file) => file.async('string')));
          count += await this.received.store(connection, credential.rfc, xmls);
        }
      }
      saved.push(packageId);
      await this.downloads.update(download.id, {
        saved_packages: saved,
        invoice_count: () => `invoice_count + ${count}`,
      });
    }
    await this.downloads.update(download.id, { status: 'done' });
    return count;
  }

  private async split(connectionId: string, download: SatDownload): Promise<number> {
    const halves = splitRange(download.from_date, download.to_date);
    if (!halves.length) {
      await this.downloads.update(download.id, { status: 'failed', message: 'Ese día tiene más facturas de las que entrega el SAT' });
      return 0;
    }
    for (const half of halves) await this.add(connectionId, download.kind, half.from, half.to);
    await this.downloads.delete(download.id);
    return 0;
  }

  private async retry(download: SatDownload, message: string): Promise<number> {
    const attempts = download.attempts + 1;
    await this.downloads.update(download.id, {
      attempts,
      sat_id: null,
      saved_packages: null,
      message: message.slice(0, 300),
      status: attempts % MAX_ATTEMPTS === 0 ? 'failed' : 'open',
    });
    return 0;
  }

  private async find(tenantId: string, fiscalId: string): Promise<SatConnection> {
    const connection = await this.connections.findOneBy({ tenant_id: tenantId, fiscal_configuration_id: fiscalId });
    if (!connection) throw new NotFoundException('Esta empresa todavía no está conectada con el SAT');
    return connection;
  }

  private get connections() {
    return this.dataSource.getRepository(SatConnection);
  }

  private get downloads() {
    return this.dataSource.getRepository(SatDownload);
  }
}
