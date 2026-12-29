import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DataSource, In } from 'typeorm';
import { CreditAgreement } from '../../../entities/customers/credit-agreement.entity';
import { CreditHold } from '../../../entities/customers/credit-hold.entity';
import { Customer } from '../../../entities/customers/customer.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { ReceivablesService } from '../../accounting/services/receivables.service';
import { isWalkInDebtCustomer } from '../../accounting/utils/customer-debt-ledger.util';
import { daysBetween, receivableGroupKey } from '../../accounting/utils/receivables.util';
import { CustomerCreditService } from '../../customers/services/customer-credit.service';
import { orderTerms } from '../../delivery-billing/utils/order-documents.util';
import { getTodayDateString } from '../../pos-shifts/utils/unclosed-shift-alert';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';
import { ApproveCreditDto } from '../dto/credit-approval.dto';
import { agreementCovers, creditHoldReasons, decisionStands, splitReasons } from '../utils/credit-hold.util';

/** Etapas en las que la mercancía todavía no sale. */
const OPEN_STATUSES = ['Creada', 'Reservada', 'En Selección', 'Lista para envío', 'Lista para entrega', 'En camión'];
const money = (value: number) => Math.round(value * 100) / 100;

/**
 * Autorización de crédito (regla `credit_hold`, apagada por defecto).
 * Al crear o cambiar una orden a crédito se revisa lo vencido de la razón social y el límite del cliente.
 * Si no pasa, espera a Cobranza: no se surte ni sale. Las órdenes anteriores a la regla no se tocan.
 */
@Injectable()
export class CreditHoldService {
  private readonly logger = new Logger(CreditHoldService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly receivables: ReceivablesService,
    private readonly credits: CustomerCreditService,
    private readonly rules: ControlDeskSettingsService,
  ) {}

  /** No falla: la orden ya se guardó. Si la revisión truena, queda por autorizar para que nadie se brinque el control. */
  async sync(tenantId: string, orderId: string): Promise<void> {
    if (!(await this.rules.get(tenantId)).credit_hold) return;
    try {
      await this.evaluate(tenantId, orderId);
    } catch (error) {
      this.logger.error(`No se pudo revisar el crédito de ${orderId}: ${(error as Error).message}`);
      await this.dataSource
        .query(
          `INSERT IGNORE INTO sales_order_credit_holds (id, tenant_id, sales_order_id, customer_id, status, reasons, order_total)
           SELECT UUID(), tenant_id, id, customer_id, 'pending', 'unchecked', total FROM inv_s_sales_orders
            WHERE id = ? AND tenant_id = ? AND sales_order_type <> 'POS' AND customer_id IS NOT NULL`,
          [orderId, tenantId],
        )
        .catch((err) => this.logger.error(`Tampoco se pudo retener ${orderId}: ${(err as Error).message}`));
    }
  }

  private async evaluate(tenantId: string, orderId: string): Promise<void> {
    const repo = this.dataSource.getRepository(CreditHold);
    const [order, hold] = await Promise.all([
      this.dataSource.getRepository(SalesOrder).findOne({ where: { id: orderId, tenant_id: tenantId }, relations: ['customer'] }),
      repo.findOne({ where: { sales_order_id: orderId, tenant_id: tenantId } }),
    ]);
    const release = async () => {
      if (hold && hold.status !== 'released') await repo.update({ id: hold.id }, { status: 'released', agreement_id: null });
    };
    if (
      !order?.customer ||
      order.sales_order_type === 'POS' ||
      order.payment_status === 'Pagado' ||
      !OPEN_STATUSES.includes(order.general_status) ||
      isWalkInDebtCustomer(order.customer as never)
    ) {
      return release();
    }

    const credit = await this.credits.getSnapshotForFiscal(order.customer, order.fiscal_configuration_id);
    if (orderTerms(order, credit.credit_enabled) !== 'credit') return release();

    const today = getTodayDateString();
    const customerIds = await this.receivables.relatedCustomers(tenantId, order.customer_id, 'company');
    const { documents, parties } = await this.receivables.documents(tenantId, { customerIds, cutDate: today });
    const pesos = documents.filter((document) => document.currency === 'MXN');
    const total = (rows: typeof pesos) => money(rows.reduce((sum, row) => sum + row.balance, 0));
    const debt = total(pesos);
    const overdue = total(pesos.filter((row) => row.sales_order_id !== orderId && daysBetween(row.due_date, today) > 0));
    // El límite es de cada cliente y razón social que vende; lo vencido, de toda la razón social del cliente.
    const own = total(
      pesos.filter((row) => row.customer_id === order.customer_id && row.fiscal_configuration_id === order.fiscal_configuration_id),
    );
    const reasons = creditHoldReasons({
      credit_enabled: credit.credit_enabled,
      overdue,
      used: credit.credit_currency === 'MXN' ? own : credit.credit_used,
      limit: credit.credit_amount,
    });
    if (!reasons.length) return release();
    const orderTotal = Number(order.total);
    if (hold && !hold.agreement_id && decisionStands(hold.status, Number(hold.order_total), orderTotal)) return;

    const party = parties.get(order.customer_id);
    const agreement = party ? await this.activeAgreement(tenantId, receivableGroupKey(party), today) : null;
    const covered = agreementCovers(agreement, debt, today);
    // Permiso de exceder el límite del perfil del cliente: vale para una sola orden y se gasta aquí.
    const waived = !covered && credit.allow_credit_exceed && reasons.length === 1 && reasons[0] === 'limit';
    await repo.save({
      ...(hold ?? { tenant_id: tenantId, sales_order_id: orderId }),
      customer_id: order.customer_id,
      status: covered || waived ? 'approved' : 'pending',
      reasons: reasons.join(','),
      order_total: orderTotal,
      overdue,
      debt,
      credit_limit: credit.credit_enabled ? credit.credit_amount : null,
      agreement_id: covered ? agreement!.id : null,
      note: covered ? agreement!.note : waived ? 'Permiso para exceder el límite, del perfil del cliente.' : null,
      decided_by: covered ? agreement!.created_by : null,
      decided_at: covered || waived ? new Date() : null,
    });
    if (waived) await this.credits.consumeExceedWaiver(tenantId, order.customer_id, order.fiscal_configuration_id);
  }

  private activeAgreement(tenantId: string, partyKey: string, today: string): Promise<CreditAgreement | null> {
    return this.dataSource
      .getRepository(CreditAgreement)
      .createQueryBuilder('a')
      .where('a.tenant_id = :tenantId AND a.party_key = :partyKey AND a.cancelled_at IS NULL AND a.promised_date >= :today', {
        tenantId,
        partyKey,
        today,
      })
      .orderBy('a.created_at', 'DESC')
      .getOne();
  }

  /** Vuelve a revisar lo pendiente: si el cliente ya pagó, la orden se libera sola. */
  async refresh(tenantId: string): Promise<void> {
    const pending = await this.dataSource
      .getRepository(CreditHold)
      .find({ where: { tenant_id: tenantId, status: 'pending' }, select: ['sales_order_id'], order: { created_at: 'ASC' }, take: 200 });
    for (let index = 0; index < pending.length; index += 5) {
      await Promise.all(pending.slice(index, index + 5).map((row) => this.sync(tenantId, row.sales_order_id)));
    }
  }

  @Cron('0 */5 * * * *')
  async sweep(): Promise<void> {
    try {
      const rows: Array<{ tenant_id: string }> = await this.dataSource.query(
        `SELECT DISTINCT tenant_id FROM sales_order_credit_holds WHERE status = 'pending'`,
      );
      for (const { tenant_id } of rows) await this.refresh(tenant_id);
    } catch (error) {
      this.logger.warn(`Órdenes por autorizar: ${(error as Error).message}`);
    }
  }

  async count(tenantId: string): Promise<{ pending: number }> {
    if (!(await this.rules.get(tenantId)).credit_hold) return { pending: 0 };
    return { pending: await this.dataSource.getRepository(CreditHold).count({ where: { tenant_id: tenantId, status: 'pending' } }) };
  }

  /** Pendientes, lo decidido en los últimos 30 días y los acuerdos vigentes. */
  async list(tenantId: string) {
    await this.refresh(tenantId);
    const [orders, agreements]: [Array<Record<string, any>>, Array<Record<string, any>>] = await Promise.all([
      this.dataSource.query(
        `SELECT h.sales_order_id, h.customer_id, h.status, h.reasons, h.order_total, h.overdue, h.debt, h.credit_limit, h.note,
                h.agreement_id IS NOT NULL AS by_agreement, h.decided_at, h.created_at, so.folio, so.total, so.general_status,
                DATE_FORMAT(so.expected_delivery_date, '%Y-%m-%d') AS delivery_date,
                COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(c.company_name, ''), TRIM(CONCAT_WS(' ', c.name, c.lastname))) AS customer,
                TRIM(CONCAT_WS(' ', c.name, c.lastname)) AS branch,
                TRIM(CONCAT_WS(' ', s.first_name, s.last_name)) AS seller, TRIM(CONCAT_WS(' ', d.first_name, d.last_name)) AS decided_by
           FROM sales_order_credit_holds h
           JOIN inv_s_sales_orders so ON so.id = h.sales_order_id
           JOIN customers c ON c.id = h.customer_id
           LEFT JOIN users s ON s.id = COALESCE(so.assigned_seller_user_id, so.seller_user_id, so.created_by)
           LEFT JOIN users d ON d.id = h.decided_by
          WHERE h.tenant_id = ? AND (h.status = 'pending' OR (h.status IN ('approved', 'rejected') AND h.decided_at >= NOW() - INTERVAL 30 DAY))
          ORDER BY h.status = 'pending' DESC, IF(h.status = 'pending', so.expected_delivery_date, NULL), h.decided_at DESC LIMIT 300`,
        [tenantId],
      ),
      this.dataSource.query(
        `SELECT a.id, a.customer_id, DATE_FORMAT(a.promised_date, '%Y-%m-%d') AS promised_date, a.max_debt, a.note, a.created_at,
                COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(c.company_name, ''), TRIM(CONCAT_WS(' ', c.name, c.lastname))) AS customer,
                TRIM(CONCAT_WS(' ', u.first_name, u.last_name)) AS created_by
           FROM customer_credit_agreements a
           JOIN customers c ON c.id = a.customer_id LEFT JOIN users u ON u.id = a.created_by
          WHERE a.tenant_id = ? AND a.cancelled_at IS NULL AND a.promised_date >= ? ORDER BY a.promised_date`,
        [tenantId, getTodayDateString()],
      ),
    ]);
    return {
      orders: orders.map((row) => ({
        ...row,
        reasons: splitReasons(row.reasons),
        by_agreement: Number(row.by_agreement) === 1,
        order_total: Number(row.total),
        overdue: Number(row.overdue),
        debt: Number(row.debt),
        credit_limit: row.credit_limit == null ? null : Number(row.credit_limit),
      })),
      agreements: agreements.map((row) => ({ ...row, max_debt: Number(row.max_debt) })),
    };
  }

  async approve(tenantId: string, userId: string, orderId: string, dto: ApproveCreditDto): Promise<{ approved: number }> {
    const note = dto.note?.trim() || null;
    if (!dto.promised_date) {
      await this.decide(tenantId, userId, orderId, 'approved', note);
      return { approved: 1 };
    }
    if (!note) throw new BadRequestException('Escribe en qué quedaron con el cliente.');
    if (dto.promised_date < getTodayDateString()) throw new BadRequestException('La fecha del acuerdo ya pasó.');
    const hold = await this.pendingHold(tenantId, orderId);
    if (Number(hold.debt) > dto.max_debt! + 0.01) {
      throw new BadRequestException(`El adeudo máximo no cubre lo que ya debe con esta orden: ${Number(hold.debt).toFixed(2)}.`);
    }
    const customer = await this.dataSource.getRepository(Customer).findOneByOrFail({ id: hold.customer_id, tenant_id: tenantId });
    const partyKey = receivableGroupKey({ customer_id: customer.id, rfc: customer.fiscal_rfc?.trim() || null } as never);
    await this.dataSource.transaction(async (manager) => {
      // El acuerdo nuevo sustituye al anterior.
      await manager
        .createQueryBuilder()
        .update(CreditAgreement)
        .set({ cancelled_at: new Date(), cancelled_by: userId })
        .where('tenant_id = :tenantId AND party_key = :partyKey AND cancelled_at IS NULL', { tenantId, partyKey })
        .execute();
      await manager.save(CreditAgreement, {
        tenant_id: tenantId,
        party_key: partyKey,
        customer_id: customer.id,
        promised_date: dto.promised_date!.slice(0, 10),
        max_debt: dto.max_debt!,
        note,
        created_by: userId,
      });
    });
    // El acuerdo también suelta las demás órdenes de esa razón social que ya esperaban.
    const ids = await this.receivables.relatedCustomers(tenantId, customer.id, 'company');
    const repo = this.dataSource.getRepository(CreditHold);
    const waiting = await repo.find({ where: { tenant_id: tenantId, status: 'pending', customer_id: In(ids) } });
    for (const row of waiting) await this.sync(tenantId, row.sales_order_id);
    const left = await repo.count({ where: { id: In(waiting.map((row) => row.id)), status: 'pending' } });
    return { approved: waiting.length - left };
  }

  async reject(tenantId: string, userId: string, orderId: string, note: string): Promise<void> {
    if (!note.trim()) throw new BadRequestException('Escribe el motivo.');
    await this.decide(tenantId, userId, orderId, 'rejected', note.trim());
  }

  async cancelAgreement(tenantId: string, userId: string, id: string): Promise<void> {
    const result = await this.dataSource
      .createQueryBuilder()
      .update(CreditAgreement)
      .set({ cancelled_at: new Date(), cancelled_by: userId })
      .where('id = :id AND tenant_id = :tenantId AND cancelled_at IS NULL', { id, tenantId })
      .execute();
    if (!result.affected) throw new NotFoundException('Ese acuerdo ya no está vigente.');
  }

  /** Una rechazada se puede autorizar después; una autorizada ya no se rechaza desde aquí. */
  private async decide(tenantId: string, userId: string, orderId: string, status: 'approved' | 'rejected', note: string | null): Promise<void> {
    const order = await this.dataSource
      .getRepository(SalesOrder)
      .findOne({ where: { id: orderId, tenant_id: tenantId }, select: ['id', 'total'] });
    const result = await this.dataSource.getRepository(CreditHold).update(
      { tenant_id: tenantId, sales_order_id: orderId, status: In(status === 'approved' ? ['pending', 'rejected'] : ['pending']) },
      { status, note, decided_by: userId, decided_at: new Date(), agreement_id: null, order_total: Number(order?.total ?? 0) },
    );
    if (!result.affected) throw new BadRequestException('Esa orden ya no está por autorizar. Actualiza la lista.');
  }

  private async pendingHold(tenantId: string, orderId: string): Promise<CreditHold> {
    const hold = await this.dataSource
      .getRepository(CreditHold)
      .findOne({ where: { tenant_id: tenantId, sales_order_id: orderId, status: 'pending' } });
    if (!hold) throw new BadRequestException('Esa orden ya no está por autorizar. Actualiza la lista.');
    return hold;
  }
}
