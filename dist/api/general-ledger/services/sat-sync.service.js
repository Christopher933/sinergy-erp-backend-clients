"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var SatSyncService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SatSyncService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const jszip_1 = __importDefault(require("jszip"));
const typeorm_1 = require("typeorm");
const sat_connection_entity_1 = require("../../../entities/general-ledger/sat-connection.entity");
const sat_download_entity_1 = require("../../../entities/general-ledger/sat-download.entity");
const finkok_encryption_service_1 = require("../../electronic-invoicing/services/finkok-encryption.service");
const sat_credential_util_1 = require("../utils/sat-credential.util");
const sat_periods_util_1 = require("../utils/sat-periods.util");
const ledger_setup_service_1 = require("./ledger-setup.service");
const received_invoices_service_1 = require("./received-invoices.service");
const sat_client_service_1 = require("./sat-client.service");
const MAX_OPEN = 3;
const MAX_ATTEMPTS = 6;
const EXPIRES_MS = 72 * 3600_000;
let SatSyncService = SatSyncService_1 = class SatSyncService {
    dataSource;
    setup;
    client;
    received;
    cipher;
    logger = new common_1.Logger(SatSyncService_1.name);
    constructor(dataSource, setup, client, received, cipher) {
        this.dataSource = dataSource;
        this.setup = setup;
        this.client = client;
        this.received = received;
        this.cipher = cipher;
    }
    async tick() {
        try {
            const list = await this.connections.find({ where: { status: 'active' }, select: ['id'] });
            for (const { id } of list)
                await this.advance(id);
        }
        catch (error) {
            this.logger.warn(`Descarga del SAT: ${error.message}`);
        }
    }
    async view(tenantId, fiscalId) {
        const connection = await this.connections.findOneBy({ tenant_id: tenantId, fiscal_configuration_id: fiscalId });
        if (!connection)
            return null;
        const downloads = await this.downloads.find({
            where: { connection_id: connection.id, kind: 'invoices' },
            order: { from_date: 'ASC' },
        });
        const open = downloads.filter((row) => row.status === 'open');
        const failed = downloads.filter((row) => row.status === 'failed');
        const first = [...open, ...failed].map((row) => row.from_date).sort()[0];
        const updated = first ? (0, sat_periods_util_1.addDays)(first, -1) : connection.requested_to;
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
    async connect(tenantId, userId, dto, files) {
        const fiscal = await this.setup.assertFiscal(tenantId, dto.fiscal_configuration_id);
        if (!files.certificate || !files.private_key)
            throw new common_1.BadRequestException('Elige el archivo .cer y el archivo .key');
        const today = (0, sat_periods_util_1.satToday)();
        if (dto.since >= today)
            throw new common_1.BadRequestException('Elige un día anterior a hoy');
        if (dto.since < (0, sat_periods_util_1.addDays)(today, -365 * 5))
            throw new common_1.BadRequestException('El SAT solo entrega los últimos cinco años');
        let credential;
        try {
            credential = (0, sat_credential_util_1.openCredential)(files.certificate, files.private_key, dto.password);
        }
        catch (error) {
            throw new common_1.BadRequestException(error.message);
        }
        if (credential.rfc !== fiscal.rfc.trim().toUpperCase()) {
            throw new common_1.BadRequestException(`La e.firma es de ${credential.rfc} y la empresa es ${fiscal.rfc}`);
        }
        if (credential.expires_on < today)
            throw new common_1.BadRequestException(`La e.firma venció el ${credential.expires_on}`);
        try {
            await this.client.authenticate(credential);
        }
        catch (error) {
            if (error instanceof sat_client_service_1.SatCredentialError)
                throw new common_1.BadRequestException(error.message);
            this.logger.warn(`No se pudo probar la e.firma: ${error.message}`);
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
            requested_to: current && dto.since >= current.since ? current.requested_to : null,
            auto_draft: dto.auto_draft,
            status: 'active',
            last_error: null,
            created_by: userId,
        });
        this.start(saved.id);
        return (await this.view(tenantId, dto.fiscal_configuration_id));
    }
    async setOptions(tenantId, fiscalId, autoDraft) {
        const connection = await this.find(tenantId, fiscalId);
        await this.connections.update(connection.id, { auto_draft: autoDraft });
    }
    async disconnect(tenantId, fiscalId) {
        const connection = await this.find(tenantId, fiscalId);
        await this.downloads.delete({ connection_id: connection.id });
        await this.connections.delete(connection.id);
    }
    async syncNow(tenantId, fiscalId) {
        const connection = await this.find(tenantId, fiscalId);
        await this.connections.update(connection.id, { status: 'active', last_error: null });
        await this.downloads.update({ connection_id: connection.id, status: 'failed' }, { status: 'open', sat_id: null, message: null });
        this.start(connection.id);
        return (await this.view(tenantId, fiscalId));
    }
    start(id) {
        this.advance(id).catch((error) => this.logger.warn(`Descarga del SAT: ${error.message}`));
    }
    async advance(id) {
        const runner = this.dataSource.createQueryRunner();
        await runner.connect();
        try {
            const [lock] = await runner.query('SELECT GET_LOCK(?, 0) AS ok', [`sat-sync:${id}`]);
            if (Number(lock.ok) !== 1)
                return;
            try {
                await this.run(id);
            }
            finally {
                await runner.query('SELECT RELEASE_LOCK(?)', [`sat-sync:${id}`]);
            }
        }
        finally {
            await runner.release();
        }
    }
    async run(id) {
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
        if (!connection)
            return;
        const today = (0, sat_periods_util_1.satToday)();
        try {
            if (connection.expires_on < today)
                throw new sat_client_service_1.SatCredentialError('La e.firma venció. Sube la nueva para seguir');
            await this.plan(connection, today);
            const open = await this.downloads.find({
                where: { connection_id: id, status: 'open' },
                order: { from_date: 'ASC' },
                take: MAX_OPEN * 2,
            });
            if (!open.length)
                return;
            const credential = (0, sat_credential_util_1.openCredential)(Buffer.from(connection.certificate, 'base64'), Buffer.from(this.cipher.decrypt(connection.private_key_encrypted, connection.private_key_iv), 'base64'), this.cipher.decrypt(connection.password_encrypted, connection.password_iv));
            const token = await this.client.authenticate(credential);
            let stored = 0;
            for (const download of open)
                stored += await this.process(connection, credential, token, download);
            await this.connections.update(id, { last_sync_at: new Date(), last_error: null });
            if (stored && connection.auto_draft)
                await this.received.autoDraft(connection, today);
        }
        catch (error) {
            const rejected = error instanceof sat_client_service_1.SatCredentialError;
            this.logger.warn(`Descarga del SAT ${connection.fiscal_configuration_id}: ${error.message}`);
            await this.connections.update(id, {
                status: rejected ? 'rejected' : 'active',
                last_error: rejected ? error.message : 'El SAT no respondió. Se vuelve a intentar solo en unos minutos',
            });
        }
    }
    async plan(connection, today) {
        let open = await this.downloads.countBy({ connection_id: connection.id, status: 'open', kind: 'invoices' });
        while (open < MAX_OPEN) {
            const range = (0, sat_periods_util_1.nextRange)(connection.since, connection.requested_to, today);
            if (!range)
                break;
            await this.add(connection.id, 'invoices', range.from, range.to);
            connection.requested_to = range.to;
            await this.connections.update(connection.id, { requested_to: range.to });
            open++;
        }
        if (open)
            return;
        const to = (0, sat_periods_util_1.addDays)(today, -1);
        const asked = await this.downloads.existsBy({ connection_id: connection.id, kind: 'cancelled', to_date: to });
        if (asked)
            return;
        const from = (0, sat_periods_util_1.addDays)(today, -sat_periods_util_1.CANCELLED_DAYS);
        await this.downloads.delete({ connection_id: connection.id, kind: 'cancelled' });
        await this.add(connection.id, 'cancelled', from < connection.since ? connection.since : from, to);
    }
    add(connectionId, kind, from, to) {
        return this.downloads.save(this.downloads.create({ connection_id: connectionId, kind, from_date: from, to_date: to, status: 'open' }));
    }
    async process(connection, credential, token, download) {
        if (!download.sat_id) {
            const window = (0, sat_periods_util_1.queryWindow)(download.from_date, download.to_date, download.attempts);
            const result = await this.client.request(credential, token, { kind: download.kind, ...window });
            if (result.code !== '5000' || !result.id)
                return this.retry(download, result.message || 'El SAT no aceptó la solicitud');
            await this.downloads.update(download.id, { sat_id: result.id, requested_at: new Date(), message: null });
            return 0;
        }
        const result = await this.client.verify(credential, token, download.sat_id);
        if (result.state_code === '5004' || (result.state === 3 && !result.packages.length)) {
            await this.downloads.update(download.id, { status: 'done' });
            return 0;
        }
        if (result.state_code === '5003')
            return this.split(connection.id, download);
        if (result.state === 3)
            return this.save(connection, credential, token, download, result.packages);
        const age = Date.now() - new Date(download.requested_at ?? 0).getTime();
        if (result.state > 3 || age > EXPIRES_MS)
            return this.retry(download, result.message || 'El SAT no terminó la solicitud');
        return 0;
    }
    async save(connection, credential, token, download, packages) {
        const saved = [...(download.saved_packages ?? [])];
        let count = 0;
        for (const packageId of packages.filter((item) => !saved.includes(item))) {
            const zip = await jszip_1.default.loadAsync(await this.client.package(credential, token, packageId));
            const files = Object.values(zip.files).filter((file) => !file.dir);
            if (download.kind === 'cancelled') {
                for (const file of files)
                    await this.received.markCancelled(connection, (await file.async('string')).split(/\r?\n/));
            }
            else {
                const names = files.filter((file) => /\.xml$/i.test(file.name));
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
    async split(connectionId, download) {
        const halves = (0, sat_periods_util_1.splitRange)(download.from_date, download.to_date);
        if (!halves.length) {
            await this.downloads.update(download.id, { status: 'failed', message: 'Ese día tiene más facturas de las que entrega el SAT' });
            return 0;
        }
        for (const half of halves)
            await this.add(connectionId, download.kind, half.from, half.to);
        await this.downloads.delete(download.id);
        return 0;
    }
    async retry(download, message) {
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
    async find(tenantId, fiscalId) {
        const connection = await this.connections.findOneBy({ tenant_id: tenantId, fiscal_configuration_id: fiscalId });
        if (!connection)
            throw new common_1.NotFoundException('Esta empresa todavía no está conectada con el SAT');
        return connection;
    }
    get connections() {
        return this.dataSource.getRepository(sat_connection_entity_1.SatConnection);
    }
    get downloads() {
        return this.dataSource.getRepository(sat_download_entity_1.SatDownload);
    }
};
exports.SatSyncService = SatSyncService;
__decorate([
    (0, schedule_1.Cron)('0 */10 * * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SatSyncService.prototype, "tick", null);
exports.SatSyncService = SatSyncService = SatSyncService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        ledger_setup_service_1.LedgerSetupService,
        sat_client_service_1.SatClientService,
        received_invoices_service_1.ReceivedInvoicesService,
        finkok_encryption_service_1.FinkokEncryptionService])
], SatSyncService);
//# sourceMappingURL=sat-sync.service.js.map