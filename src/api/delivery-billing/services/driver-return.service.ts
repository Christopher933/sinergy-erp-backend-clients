import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { ShippingDocument } from '../../../entities/logistics/shipping-document.entity';
import { Shipping } from '../../../entities/logistics/shipping.entity';
import { PosSalePaymentMethod } from '../../../entities/pos/pos-sale-payment-method.enum';
import { PosShiftAbono } from '../../../entities/pos/pos-shift-abono.entity';
import { PosShiftsService } from '../../pos-shifts/pos-shifts.service';
import { getTodayDateString } from '../../pos-shifts/utils/unclosed-shift-alert';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';
import { SalesOrderService } from '../../sales-orders/services/sales-order.service';
import { ShippingDeliveryService } from '../../shippings/services/shipping-delivery.service';
import { UnitReturnsService } from '../../unit-returns/unit-returns.service';
import { CheckShippingDocumentDto, QueryDriverReturnsDto } from '../dto/delivery-billing.dto';
import { syncShippingDocuments } from '../utils/delivery-gate.util';
import { DriverReturnView, expectedCash, summarizeReturn } from '../utils/driver-return.util';
import { buildDriversReport, buildReturnReceipt, renderSheet } from '../utils/driver-sheets-pdf.util';
import { loadOrderBalances } from '../utils/order-documents.util';

const SHIPPING_SQL = `
  SELECT sh.id, sh.folio, DATE_FORMAT(sh.shipping_date, '%Y-%m-%d') AS date, sh.status, COALESCE(sh.cash_started_at, sh.return_started_at) AS started_at, sh.cash_closed_at,
         sh.cash_expected, sh.cash_received, sh.cash_notes, sh.returned_at, t.name AS truck_name, t.placa AS truck_placa,
         b.code AS branch_name,
         COALESCE(NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), ''), u.email, sh.external_carrier_name) AS driver_name,
         NULLIF(TRIM(CONCAT_WS(' ', cu.first_name, cu.last_name)), '') AS cashier_name,
         (SELECT ps.name FROM planner_shipments ps WHERE ps.shipping_id = sh.id LIMIT 1) AS planner_name
    FROM shippings sh
    LEFT JOIN trucks t ON t.id = sh.truck_id
    LEFT JOIN users u ON u.id = sh.driver_id
    LEFT JOIN users cu ON cu.id = sh.cash_closed_by
    LEFT JOIN billing_branches b ON b.id = sh.origin_billing_branch_id
   WHERE sh.tenant_id = ? AND EXISTS (SELECT 1 FROM shipping_stops s WHERE s.shipping_id = sh.id)`;

/** Caja recibe al chofer: documento por documento, el efectivo, y libera la unidad. */
@Injectable()
export class DriverReturnService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly rules: ControlDeskSettingsService,
    private readonly salesOrders: SalesOrderService,
    private readonly shifts: PosShiftsService,
    private readonly unitReturns: UnitReturnsService,
    private readonly delivery: ShippingDeliveryService,
  ) {}

  async list(tenantId: string, query: QueryDriverReturnsDto): Promise<DriverReturnView[]> {
    await this.assertEnabled(tenantId);
    const params: unknown[] = [tenantId];
    let where = '';
    const add = (sql: string, ...values: unknown[]) => {
      where += ` AND ${sql}`;
      params.push(...values);
    };
    const status = query.status ?? 'pending';
    // Sigue pendiente hasta terminar los dos pasos: mercancía y Caja.
    if (status === 'pending') add(`sh.status = 'En Ruta'`);
    else if (status === 'closed') add(`(sh.status <> 'En Ruta' AND sh.cash_closed_at IS NOT NULL)`);
    else add(`(sh.status = 'En Ruta' OR sh.cash_closed_at IS NOT NULL)`);
    if (query.billing_branch_id) add('sh.origin_billing_branch_id = ?', query.billing_branch_id);
    if (query.date_from) add('sh.shipping_date >= ?', query.date_from.slice(0, 10));
    if (query.date_to) add('sh.shipping_date <= ?', query.date_to.slice(0, 10));
    return this.load(tenantId, `${where} ORDER BY sh.shipping_date DESC, sh.created_at DESC LIMIT 200`, params);
  }

  async findOne(tenantId: string, id: string): Promise<DriverReturnView> {
    await this.assertEnabled(tenantId);
    const shipping = await this.shipping(tenantId, id);
    if (shipping.status === 'En Ruta' && !shipping.cash_closed_at) {
      await syncShippingDocuments(this.dataSource, tenantId, id);
    }
    return this.view(tenantId, id);
  }

  /** La unidad llegó: un solo inicio para mercancía y Caja. Desde aquí Logística ya no mueve sus órdenes. */
  async start(tenantId: string, userId: string, id: string): Promise<DriverReturnView> {
    await this.openShipping(tenantId, id);
    await this.dataSource.query(
      `UPDATE shippings
          SET cash_started_at = COALESCE(cash_started_at, NOW()),
              return_started_by = IF(return_started_at IS NULL, ?, return_started_by),
              return_started_at = COALESCE(return_started_at, NOW())
        WHERE id = ? AND tenant_id = ?`,
      [userId, id, tenantId],
    );
    await this.delivery.emitChange(tenantId, id, { return_started: true, source: 'cash' });
    return this.findOne(tenantId, id);
  }

  async check(tenantId: string, userId: string, id: string, documentId: string, dto: CheckShippingDocumentDto): Promise<DriverReturnView> {
    await this.openShipping(tenantId, id);
    const repo = this.dataSource.getRepository(ShippingDocument);
    const document = await repo.findOne({ where: { id: documentId, shipping_id: id, tenant_id: tenantId } });
    if (!document) throw new NotFoundException('Documento no encontrado');
    if (document.payment_id) throw new BadRequestException(`El efectivo de ${document.folio} ya quedó registrado.`);
    const received = dto.status === 'received';
    if (received && document.collects_cash && dto.amount_received == null) {
      throw new BadRequestException(`Indica cuánto efectivo entregó el chofer por ${document.folio}.`);
    }
    await repo.update(
      { id: document.id },
      {
        status: dto.status,
        amount_received: received && document.collects_cash ? dto.amount_received! : null,
        notes: dto.notes?.trim() || null,
        checked_at: dto.status === 'pending' ? null : new Date(),
        checked_by: dto.status === 'pending' ? null : userId,
      },
    );
    await this.dataSource.query(`UPDATE shippings SET cash_started_at = COALESCE(cash_started_at, NOW()) WHERE id = ? AND tenant_id = ?`, [id, tenantId]);
    return this.view(tenantId, id);
  }

  /** Cierra Caja. Si Almacén ya revisó la mercancía, también termina el envío y libera la unidad. */
  async close(tenantId: string, userId: string, id: string, notes?: string) {
    return this.exclusive(id, async () => {
      const shipping = await this.openShipping(tenantId, id);
      const view = await this.findOne(tenantId, id);
      if (view.blockers.length) throw new BadRequestException(view.blockers[0]);
      await this.registerCash(tenantId, userId, shipping, view);
      await this.dataSource.getRepository(Shipping).update(
        { id, tenant_id: tenantId },
        {
          cash_started_at: shipping.cash_started_at ?? new Date(),
          cash_closed_at: new Date(),
          cash_closed_by: userId,
          cash_expected: view.cash_expected,
          cash_received: view.cash_received,
          cash_notes: notes?.trim() || null,
        },
      );
      let warnings: string[] = [];
      if (view.goods_reviewed) {
        try {
          ({ warnings } = await this.unitReturns.close(id, tenantId, userId, { notes: undefined }));
        } catch (error) {
          warnings = [`Caja quedó cerrada, pero el envío no se terminó: ${(error as Error).message}`];
        }
      } else {
        await this.delivery.emitChange(tenantId, id, { source: 'cash' });
      }
      return { ...(await this.view(tenantId, id)), warnings };
    });
  }

  async receiptPdf(tenantId: string, id: string): Promise<{ buffer: Buffer; fileName: string }> {
    const view = await this.findOne(tenantId, id);
    return { buffer: await renderSheet(buildReturnReceipt(view)), fileName: `Retorno-${view.folio ?? 'envio'}.pdf` };
  }

  /** Todos los choferes con sus folios. */
  async reportPdf(tenantId: string, query: QueryDriverReturnsDto): Promise<{ buffer: Buffer; fileName: string }> {
    const views = await this.list(tenantId, query);
    if (!views.length) throw new BadRequestException('No hay choferes con esos filtros.');
    return { buffer: await renderSheet(buildDriversReport(views, query)), fileName: 'Reporte-de-choferes.pdf' };
  }

  // ---------------------------------------------------------------- Dinero

  /** Cada cobro entra como pago de su orden y al corte abierto. Si algo falla, al reintentar sigue donde se quedó. */
  private async registerCash(tenantId: string, userId: string, shipping: Shipping, view: DriverReturnView): Promise<void> {
    const rows = view.documents.filter((document) => document.collects_cash && !document.payment_id && (document.amount_received ?? 0) > 0);
    const documents = this.dataSource.getRepository(ShippingDocument);
    if (rows.length) {
      const branchId = shipping.origin_billing_branch_id;
      const { shift } = branchId ? await this.shifts.resolveBranchCajaShift(tenantId, branchId) : { shift: null };
      if (!shift) throw new BadRequestException('No hay corte abierto en la sucursal. Ábrelo en Caja para recibir el efectivo.');
      const abonos = this.dataSource.getRepository(PosShiftAbono);
      for (const row of rows) {
        const amount = row.amount_received!;
        const { payment } = await this.salesOrders.createPayment(
          row.sales_order_id,
          {
            amount,
            payment_date: getTodayDateString(),
            payment_method: PosSalePaymentMethod.CASH,
            currency: 'MXN',
            notes: `Cobró ${view.driver_name ?? 'el chofer'} · ${view.folio ?? 'envío'} · ${row.folio}`,
          },
          tenantId,
          userId,
          'pos_cobranza',
        );
        await documents.update({ id: row.id! }, { payment_id: payment.id });
        await abonos.save(
          abonos.create({
            id: uuidv4(),
            tenant_id: tenantId,
            sales_order_id: row.sales_order_id,
            pos_daily_shift_id: shift.id,
            sales_order_payment_id: payment.id,
            payment_method: PosSalePaymentMethod.CASH,
            amount_mxn: amount,
            amount_cash_mxn: amount,
            created_by: userId,
          }),
        );
      }
    }
    for (const row of view.documents) await documents.update({ id: row.id! }, { amount_expected: row.expected });
  }

  // ---------------------------------------------------------------- Lectura

  private async view(tenantId: string, id: string): Promise<DriverReturnView> {
    const [view] = await this.load(tenantId, ' AND sh.id = ?', [tenantId, id]);
    if (!view) throw new NotFoundException('Envío no encontrado');
    return view;
  }

  private async load(tenantId: string, where: string, params: unknown[]): Promise<DriverReturnView[]> {
    const shippings: any[] = await this.dataSource.query(`${SHIPPING_SQL}${where}`, params);
    if (!shippings.length) return [];
    const marks = shippings.map(() => '?').join(', ');
    const ids = shippings.map((row) => row.id);
    const rows: any[] = await this.dataSource.query(
      `SELECT st.shipping_id, st.sales_order_id, st.stop_sequence, st.delivery_status, st.approved_status, so.folio AS order_folio, so.total,
              c.company_name, c.name AS customer_first, c.lastname AS customer_last, r.name AS route_name,
              sd.id, sd.folio, sd.kind, sd.collects_cash, sd.amount_due, sd.amount_expected, sd.amount_received, sd.status, sd.notes, sd.payment_id,
              (SELECT COALESCE(SUM(${LINE_AMOUNT('l.returned_good_quantity + l.returned_damaged_quantity')}), 0)
                 FROM shipping_stop_lines l JOIN inv_s_sales_order_details d ON d.id = l.sales_order_detail_id
                WHERE l.shipping_stop_id = st.id AND l.pending_action = 'drop') AS dropped,
              (SELECT COALESCE(SUM(${LINE_AMOUNT('d.quantity')}), 0) FROM inv_s_sales_order_details d WHERE d.sales_order_id = so.id) AS gross
         FROM shipping_stops st
         JOIN inv_s_sales_orders so ON so.id = st.sales_order_id
         LEFT JOIN customers c ON c.id = so.customer_id
         LEFT JOIN logistics_routes r ON r.id = c.default_route_id
         LEFT JOIN shipping_documents sd ON sd.shipping_id = st.shipping_id AND sd.sales_order_id = st.sales_order_id
        WHERE st.tenant_id = ? AND st.shipping_id IN (${marks})
        ORDER BY st.stop_sequence`,
      [tenantId, ...ids],
    );
    const balances = await loadOrderBalances(this.dataSource, tenantId, [...new Set(rows.map((row) => row.sales_order_id))]);
    return shippings.map((shipping) => {
      const own = rows.filter((row) => row.shipping_id === shipping.id);
      const closed = !!shipping.cash_closed_at;
      return summarizeReturn({
        id: shipping.id,
        folio: shipping.folio,
        date: shipping.date,
        status: shipping.status,
        driver_name: shipping.driver_name,
        unit: [shipping.truck_name, shipping.truck_placa].filter(Boolean).join(' · ') || null,
        branch_name: shipping.branch_name,
        route: shipping.planner_name || [...new Set(own.map((row) => row.route_name).filter(Boolean))].join(', ') || null,
        started_at: iso(shipping.started_at),
        closed_at: iso(shipping.cash_closed_at),
        cashier_name: shipping.cashier_name,
        notes: shipping.cash_notes,
        returned_at: iso(shipping.returned_at),
        goods_done: own.filter((row) => !!row.approved_status).length,
        goods_reviewed: own.every((row) => !!row.approved_status),
        documents: own.map((row) => {
          const balance = balances.get(row.sales_order_id) ?? 0;
          const collects = Number(row.collects_cash) === 1;
          const outcome = row.approved_status ?? row.delivery_status ?? null;
          const dropped = Number(row.gross) > 0 ? (Number(row.dropped) / Number(row.gross)) * Number(row.total) : 0;
          return {
            id: row.id ?? null,
            sales_order_id: row.sales_order_id,
            order_folio: row.order_folio,
            customer_name:
              row.company_name?.trim() || [row.customer_first, row.customer_last].filter(Boolean).join(' ').trim() || 'Cliente',
            folio: row.folio ?? null,
            kind: row.kind ?? null,
            collects_cash: collects,
            amount_due: Number(row.amount_due) || 0,
            expected:
              closed || row.payment_id
                ? Number(row.amount_expected ?? row.amount_received ?? 0)
                : expectedCash({ collects, outcome, balance, dropped }),
            balance,
            amount_received: row.amount_received == null ? null : Number(row.amount_received),
            outcome,
            status: row.status ?? 'pending',
            notes: row.notes ?? null,
            payment_id: row.payment_id ?? null,
          };
        }),
      });
    });
  }

  private async shipping(tenantId: string, id: string): Promise<Shipping> {
    const shipping = await this.dataSource.getRepository(Shipping).findOne({ where: { id, tenant_id: tenantId } });
    if (!shipping) throw new NotFoundException('Envío no encontrado');
    return shipping;
  }

  private async openShipping(tenantId: string, id: string): Promise<Shipping> {
    await this.assertEnabled(tenantId);
    const shipping = await this.shipping(tenantId, id);
    if (shipping.cash_closed_at) throw new BadRequestException('Caja ya cerró este retorno.');
    if (shipping.status !== 'En Ruta') throw new BadRequestException('El viaje no está en ruta.');
    return shipping;
  }

  private async assertEnabled(tenantId: string): Promise<void> {
    const { cash_return } = await this.rules.get(tenantId);
    if (!cash_return) throw new ForbiddenException('La recepción de choferes en Caja no está activa en esta organización.');
  }

  /** Un doble clic no registra dos veces el dinero. */
  private async exclusive<T>(id: string, action: () => Promise<T>): Promise<T> {
    const runner = this.dataSource.createQueryRunner();
    const key = `driver-return:${id}`;
    try {
      const [row] = await runner.query('SELECT GET_LOCK(?, 0) AS free', [key]);
      if (Number(row?.free) !== 1) throw new BadRequestException('Este retorno se está cerrando. Espera un momento.');
      try {
        return await action();
      } finally {
        await runner.query('SELECT RELEASE_LOCK(?)', [key]);
      }
    } finally {
      await runner.release();
    }
  }
}

/** Importe de una cantidad con descuento e impuestos de su renglón. */
function LINE_AMOUNT(quantity: string): string {
  return `(${quantity}) * GREATEST(0, d.unit_price - COALESCE(d.discount_unit, 0)) * (1 + (COALESCE(d.iva_percentage, 0) + COALESCE(d.ieps_percentage, 0)) / 100)`;
}

function iso(value: Date | string | null | undefined): string | null {
  return value ? new Date(value).toISOString() : null;
}
