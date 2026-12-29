import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { CustomerSchedule, ScheduleKind } from '../../../entities/accounting/customer-schedule.entity';
import { Customer } from '../../../entities/customers/customer.entity';
import { getTodayDateString } from '../../pos-shifts/utils/unclosed-shift-alert';
import { PermissionService } from '../../rbac/services/permission.service';
import { SalesOrderInvoiceEmailService } from '../../sales-orders/services/sales-order-invoice-email.service';
import { SaveScheduleDto } from '../dto/customer-schedule.dto';
import { customerDebtDisplayName } from '../utils/customer-debt-ledger.util';
import { completeSchedule } from '../utils/customer-schedule.util';
import { receivableGroupKey } from '../utils/receivables.util';
import { ReceivablesExportService } from './receivables-export.service';
import { ReceivablesService } from './receivables.service';

interface Actor {
  tenantId: string;
  userId: string;
}

/**
 * Programación por razón social: cada cuándo enviar el estado de cuenta o facturar sus remisiones.
 * El estado de cuenta solo lo cambia el agente asignado al cliente o quien autoriza crédito (admin de cobranza).
 */
@Injectable()
export class CustomerScheduleService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly receivables: ReceivablesService,
    private readonly exports: ReceivablesExportService,
    private readonly permissions: PermissionService,
    private readonly mail: SalesOrderInvoiceEmailService,
  ) {}

  /** Todo lo programado, primero lo que ya toca. */
  async list(actor: Actor, kind: ScheduleKind) {
    const rows: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT s.party_key, s.customer_id, s.frequency, DATE_FORMAT(s.next_date, '%Y-%m-%d') AS next_date, s.note, s.last_done_at,
              c.name, c.lastname, c.company_name, c.fiscal_razon_social, c.fiscal_rfc AS rfc,
              COALESCE(NULLIF(TRIM(c.email), ''), NULLIF(TRIM(c.additional_email), '')) AS email,
              c.collection_agent_user_id AS agent_id, TRIM(CONCAT_WS(' ', a.first_name, a.last_name)) AS agent,
              TRIM(CONCAT_WS(' ', d.first_name, d.last_name)) AS last_done_by
         FROM acc_customer_schedules s JOIN customers c ON c.id = s.customer_id
         LEFT JOIN users a ON a.id = c.collection_agent_user_id LEFT JOIN users d ON d.id = s.last_done_by
        WHERE s.tenant_id = ? AND s.kind = ? AND s.next_date IS NOT NULL ORDER BY s.next_date, c.fiscal_razon_social`,
      [actor.tenantId, kind],
    );
    const debts = new Map<string, { balance: number; overdue: number }>();
    const admin = kind === 'statement' && (await this.isCollectionAdmin(actor));
    const today = getTodayDateString();
    if (kind === 'statement' && rows.length) {
      const { documents, parties } = await this.receivables.documents(actor.tenantId, { cutDate: today });
      for (const document of documents) {
        if (document.currency !== 'MXN') continue;
        const key = receivableGroupKey(parties.get(document.customer_id)!);
        const debt = debts.get(key) ?? { balance: 0, overdue: 0 };
        debt.balance += document.balance;
        if (document.due_date < today) debt.overdue += document.balance;
        debts.set(key, debt);
      }
    }
    return rows.map(({ name, lastname, company_name, fiscal_razon_social, ...row }) => ({
      ...row,
      customer: customerDebtDisplayName({ name, lastname, company_name, fiscal_razon_social } as never),
      due: row.next_date <= today,
      ...(kind === 'statement' ? { ...(debts.get(row.party_key) ?? { balance: 0, overdue: 0 }) } : {}),
      can_edit: kind === 'invoicing' || admin || row.agent_id === actor.userId,
    }));
  }

  async get(actor: Actor, customerId: number, kind: ScheduleKind) {
    const { key, members } = await this.party(actor.tenantId, customerId);
    const schedule = await this.dataSource
      .getRepository(CustomerSchedule)
      .findOne({ where: { tenant_id: actor.tenantId, party_key: key, kind } });
    return {
      schedule: schedule?.next_date ? { frequency: schedule.frequency, next_date: schedule.next_date, note: schedule.note } : null,
      last_done_at: schedule?.last_done_at ?? null,
      can_edit: await this.canEdit(actor, members, kind),
    };
  }

  async save(actor: Actor, customerId: number, dto: SaveScheduleDto) {
    if (dto.next_date < getTodayDateString()) throw new BadRequestException('La fecha ya pasó. Elige hoy o después.');
    const { key, members } = await this.party(actor.tenantId, customerId);
    await this.assertCanEdit(actor, members, dto.kind);
    const day = dto.next_date.slice(0, 10);
    await this.dataSource.getRepository(CustomerSchedule).upsert(
      {
        tenant_id: actor.tenantId,
        party_key: key,
        customer_id: customerId,
        kind: dto.kind,
        frequency: dto.frequency,
        month_day: Number(day.slice(8)),
        next_date: day,
        note: dto.note?.trim() || null,
        updated_by: actor.userId,
      },
      ['tenant_id', 'party_key', 'kind'],
    );
    return this.get(actor, customerId, dto.kind);
  }

  async remove(actor: Actor, customerId: number, kind: ScheduleKind): Promise<void> {
    const { key, members } = await this.party(actor.tenantId, customerId);
    await this.assertCanEdit(actor, members, kind);
    await this.dataSource.getRepository(CustomerSchedule).delete({ tenant_id: actor.tenantId, party_key: key, kind });
  }

  /** Ya se hizo: pasa a la siguiente fecha. */
  async done(actor: Actor, customerId: number, kind: ScheduleKind): Promise<void> {
    const { key, members } = await this.party(actor.tenantId, customerId);
    await this.assertCanEdit(actor, members, kind);
    const moved = await completeSchedule(this.dataSource, {
      tenantId: actor.tenantId,
      partyKey: key,
      kind,
      userId: actor.userId,
      today: getTodayDateString(),
      early: true,
    });
    if (!moved) throw new NotFoundException('Este cliente no tiene nada programado.');
  }

  /** Manda el estado de cuenta con saldo pendiente. Siempre lo pide una persona: no hay envío automático. */
  async sendStatement(actor: Actor, customerId: number, toEmail: string): Promise<void> {
    const { key, members } = await this.party(actor.tenantId, customerId);
    await this.assertCanEdit(actor, members, 'statement');
    const file = await this.exports.statementPdf(actor.tenantId, { customer_id: customerId, scope: 'company', only_pending: true } as never);
    await this.mail.sendViaResend(actor.tenantId, {
      toEmail: toEmail.trim(),
      cc: [],
      subject: 'Estado de cuenta',
      html: '<p>Buen día.</p><p>Le compartimos su estado de cuenta con los documentos pendientes de pago.</p><p>Si ya realizó algún pago, por favor envíenos su comprobante.</p>',
      attachments: [{ filename: file.filename, content: file.buffer.toString('base64') }],
    });
    await completeSchedule(this.dataSource, {
      tenantId: actor.tenantId,
      partyKey: key,
      kind: 'statement',
      userId: actor.userId,
      today: getTodayDateString(),
      early: true,
    });
  }

  private async party(tenantId: string, customerId: number): Promise<{ key: string; members: Customer[] }> {
    const repo = this.dataSource.getRepository(Customer);
    const customer = await repo.findOne({ where: { id: customerId, tenant_id: tenantId } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');
    const ids = await this.receivables.relatedCustomers(tenantId, customerId, 'company');
    const members = await repo.find({ where: { tenant_id: tenantId, id: In(ids) }, select: ['id', 'collection_agent_user_id'] });
    return { key: receivableGroupKey({ customer_id: customerId, company: '', rfc: customer.fiscal_rfc ?? null }), members };
  }

  private isCollectionAdmin(actor: Actor): Promise<boolean> {
    return this.permissions.hasPermission(actor.userId, actor.tenantId, 'Accounting', 'ManageStatements');
  }

  private async canEdit(actor: Actor, members: Customer[], kind: ScheduleKind): Promise<boolean> {
    if (kind === 'invoicing') return this.permissions.hasPermission(actor.userId, actor.tenantId, 'electronic_invoices', 'Stamp');
    if (members.some((member) => member.collection_agent_user_id === actor.userId)) return true;
    return this.isCollectionAdmin(actor);
  }

  private async assertCanEdit(actor: Actor, members: Customer[], kind: ScheduleKind): Promise<void> {
    if (await this.canEdit(actor, members, kind)) return;
    throw new ForbiddenException(
      kind === 'invoicing'
        ? 'No tienes permiso para facturar.'
        : 'Solo su agente de cobranza o el administrador de cobranza pueden cambiar esto.',
    );
  }
}
