import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { DocumentLanguage } from '../../../common/enums/document-language.enum';
import { Customer } from '../../../entities/customers/customer.entity';
import { ElectronicInvoiceOrder } from '../../../entities/electronic-invoicing/electronic-invoice-order.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { SalesOrderDetail } from '../../../entities/sales-orders/sales-order-detail.entity';
import { assertSalesOrderNotInGlobalInvoice } from '../../accounting/utils/global-invoice.util';
import { completeSchedule } from '../../accounting/utils/customer-schedule.util';
import { getTodayDateString } from '../../pos-shifts/utils/unclosed-shift-alert';
import { receivableGroupKey } from '../../accounting/utils/receivables.util';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { loadOrderDocuments } from '../../delivery-billing/utils/order-documents.util';
import { DocumentFormatsService } from '../../document-formats/document-formats.service';
import { InvoiceRemissionsDto } from '../dto/remission.dto';
import { applyRedelivery, redeliveriesById } from '../utils/current-delivery.util';
import { buildOrdersInvoice } from '../utils/orders-invoice.util';
import { OrderDocumentService } from './order-document.service';
import { SalesOrderCreationSettingsService } from './sales-order-creation-settings.service';
import { SalesOrderPdfService } from './sales-order-pdf.service';
import { SalesOrderService } from './sales-order.service';

export const REMISSION_PDF_LABELS = { title: 'REMISIÓN', subtitle: 'Nota de remisión' };

/** Remisión: la venta se entrega sin factura y después varias se facturan juntas. Los pagos se aplican en cobranza. */
@Injectable()
export class RemissionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly salesOrders: SalesOrderService,
    private readonly invoices: ElectronicInvoiceService,
    private readonly orderPdf: SalesOrderPdfService,
    private readonly settings: SalesOrderCreationSettingsService,
    private readonly documents: OrderDocumentService,
    private readonly formats: DocumentFormatsService,
  ) {}

  /** Nota de remisión de una orden, con su folio RE si la empresa los usa. */
  async pdf(tenantId: string, orderId: string): Promise<{ buffer: Buffer; fileName: string }> {
    await this.assertEnabled(tenantId);
    let documents = (await loadOrderDocuments(this.dataSource, tenantId, [orderId])).get(orderId) ?? [];
    if (!documents.length && (await this.documents.numberRemissions(tenantId, [orderId]))) {
      documents = (await loadOrderDocuments(this.dataSource, tenantId, [orderId])).get(orderId) ?? [];
    }
    return this.documentPdf(tenantId, orderId, documents.find((document) => document.kind === 'RE')?.folio ?? null);
  }

  /** Remisión (RE) o notificación (N) impresa con su propio folio. La remisión usa el formato que eligió la razón social. */
  async documentPdf(
    tenantId: string,
    orderId: string,
    folio: string | null,
    redeliveryId: string | null = null,
  ): Promise<{ buffer: Buffer; fileName: string }> {
    const order = await this.salesOrders.loadOrderForPdf(orderId, tenantId);
    if (!order) throw new NotFoundException('Orden de venta no encontrada');
    if (redeliveryId) await this.onlyRedelivered(order, redeliveryId);
    const notice = folio?.startsWith('N-');
    const labels = notice ? { title: 'NOTIFICACIÓN', subtitle: 'Notificación de entrega' } : REMISSION_PDF_LABELS;
    const custom = notice ? null : await this.formats.remission(tenantId, order, folio ?? order.folio);
    const buffer =
      custom ??
      (await this.orderPdf.generatePdf(order, DocumentLanguage.ES, folio ? { ...labels, documentFolio: folio } : labels));
    return { buffer, fileName: `${notice ? 'Notificacion' : 'Remision'}-${folio ?? order.folio}.pdf` };
  }

  /** La N de una reposición solo lleva lo que se repone, con su propio importe. */
  private async onlyRedelivered(order: SalesOrder, redeliveryId: string): Promise<void> {
    const redelivery = (await redeliveriesById(this.dataSource.manager, [redeliveryId])).get(redeliveryId);
    if (!redelivery) return;
    order.line_items = applyRedelivery<SalesOrderDetail>(order.line_items ?? [], redelivery);
    const sum = (amount: (line: SalesOrderDetail) => number) =>
      Math.round(order.line_items.reduce((total, line) => total + amount(line), 0) * 100) / 100;
    const gross = (line: SalesOrderDetail) => Number(line.quantity) * Number(line.unit_price || 0);
    const net = (line: SalesOrderDetail) => Number(line.quantity) * Math.max(0, Number(line.unit_price || 0) - Number(line.discount_unit || 0));
    const totals = {
      subtotal: sum(gross),
      discount_total: sum((line) => gross(line) - net(line)),
      iva_total: sum((line) => (net(line) * Number(line.iva_percentage || 0)) / 100),
      ieps_total: sum((line) => (net(line) * Number(line.ieps_percentage || 0)) / 100),
    };
    Object.assign(order, totals, {
      created_at: redelivery.created_at,
      global_discount_amount: 0,
      total: Math.round((totals.subtotal - totals.discount_total + totals.iva_total + totals.ieps_total) * 100) / 100,
    });
  }

  /** Una sola factura con los productos de todas las remisiones elegidas. */
  invoice(tenantId: string, userId: string, dto: InvoiceRemissionsDto) {
    return this.exclusive(tenantId, async () => {
      const customer = await this.customer(tenantId, dto.customer_id);
      const states = await this.selected(tenantId, customer, dto.order_ids);
      for (const { order, invoice, toWeigh } of states) {
        if (invoice) throw new BadRequestException(`${order.folio} ya tiene factura.`);
        if (toWeigh) throw new BadRequestException(`${order.folio} tiene productos por pesar. Captura los kilos antes de facturar.`);
        await assertSalesOrderNotInGlobalInvoice(this.dataSource.manager, tenantId, order.id);
      }
      const orders = states.map((state) => state.order);
      const [first] = orders;
      if (orders.some((order) => order.fiscal_configuration_id !== first.fiscal_configuration_id)) {
        throw new BadRequestException('Las remisiones son de distintas razones sociales. Factúralas por separado.');
      }
      if (orders.some((order) => (order.currency || 'MXN') !== 'MXN')) {
        throw new BadRequestException('Solo se facturan juntas remisiones en pesos.');
      }
      if (orders.some((order) => order.advance_invoice_id)) {
        throw new BadRequestException('Una de las órdenes tiene anticipo. Factúrala desde su detalle.');
      }

      const built = buildOrdersInvoice({ orders, customer, serie: 'REM', ...dto });
      const invoice = await this.documents.stampNumbered(
        tenantId,
        userId,
        {
          orders,
          customer,
          xml: built.xml,
          series: 'REM',
          folio: first.folio,
          terms: dto.metodo_pago === 'PPD' ? 'credit' : 'cash',
          collectsCash: false,
        },
        ({ xml, series, folio }) =>
          this.invoices.stamp(tenantId, userId, {
            fiscal_configuration_id: first.fiscal_configuration_id,
            source_module: 'sales_orders',
            source_id: first.id,
            xml,
            rfc_receptor: built.receptor.rfc,
            receptor_nombre: built.receptor.nombre,
            subtotal: built.subtotal,
            total: built.total,
            currency: 'MXN',
            series,
            folio,
            tipo_comprobante: 'I',
            metadata: {
              customer_id: customer.id,
              sales_order_folio: first.folio,
              grouped_order_ids: orders.map((order) => order.id),
            },
          }),
      );
      await this.dataSource.getRepository(ElectronicInvoiceOrder).insert(
        orders.map((order) => ({
          tenant_id: tenantId,
          electronic_invoice_id: invoice.id,
          sales_order_id: order.id,
          amount: String(order.total),
        })),
      );
      // Si hoy tocaba facturarle, su programación pasa a la siguiente fecha.
      await completeSchedule(this.dataSource, {
        tenantId,
        partyKey: remissionGroup(customer),
        kind: 'invoicing',
        userId,
        today: getTodayDateString(),
      });
      return {
        id: invoice.id,
        sales_order_id: first.id,
        folio: `${invoice.series}-${invoice.folio}`,
        uuid: invoice.uuid,
        total: built.total,
        orders: orders.map((order) => order.folio),
      };
    });
  }

  /** Pueden ser de varias sucursales del cliente, pero todas de la misma razón social (RFC). */
  private async selected(tenantId: string, customer: Customer, orderIds: string[]) {
    const states = await this.states(tenantId, orderIds);
    const group = remissionGroup(customer);
    if (states.length !== orderIds.length || states.some(({ order }) => !order.customer || remissionGroup(order.customer) !== group)) {
      throw new BadRequestException('Una de las remisiones ya no existe o es de otra razón social.');
    }
    const cancelled = states.find(({ order }) => order.general_status === 'Cancelada');
    if (cancelled) throw new BadRequestException(`${cancelled.order.folio} está cancelada.`);
    return states;
  }

  /** Cada orden con su factura vigente. */
  private async states(tenantId: string, ids: string[]) {
    if (!ids.length) return [];
    const orders = await this.dataSource.getRepository(SalesOrder).find({
      where: { id: In(ids), tenant_id: tenantId },
      relations: {
        customer: true,
        fiscal_configuration: true,
        billing_branch: true,
        warehouse: { billing_branch: true },
        line_items: { product: true, product_uom: { uom: true } },
      },
      order: { created_at: 'ASC', folio: 'ASC' },
    });
    return Promise.all(
      orders.map(async (order) => {
        const vigentes = await this.invoices.findVigenteBySource(tenantId, 'sales_orders', order.id);
        return {
          order,
          invoice:
            vigentes.find((invoice) => (invoice.tipo_comprobante || 'I') === 'I' && invoice.invoice_role !== 'advance') ?? null,
          toWeigh: (order.line_items ?? []).some((line) => !(Number(line.quantity) > 0)),
        };
      }),
    );
  }

  private async customer(tenantId: string, id: number): Promise<Customer> {
    const customer = await this.dataSource.getRepository(Customer).findOne({ where: { id, tenant_id: tenantId } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');
    return customer;
  }

  private async assertEnabled(tenantId: string): Promise<void> {
    const rules = await this.settings.getRules(tenantId);
    if (!rules.remissions) throw new ForbiddenException('Las remisiones no están activas en esta organización.');
  }

  /** Una factura a la vez por organización: un doble clic no factura dos veces. */
  private async exclusive<T>(tenantId: string, action: () => Promise<T>): Promise<T> {
    await this.assertEnabled(tenantId);
    const runner = this.dataSource.createQueryRunner();
    const key = `remissions:${tenantId}`;
    try {
      const [row] = await runner.query('SELECT GET_LOCK(?, 0) AS free', [key]);
      if (Number(row?.free) !== 1) {
        throw new BadRequestException('Se está timbrando otra factura de remisiones. Espera un momento.');
      }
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

/** Mismo criterio que la cobranza: la razón social es el RFC, no el nombre. */
function remissionGroup(customer: Customer): string {
  return receivableGroupKey({ customer_id: Number(customer.id), company: '', rfc: customer.fiscal_rfc ?? null });
}
