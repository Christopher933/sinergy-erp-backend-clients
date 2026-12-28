import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { DocumentLanguage } from '../../../common/enums/document-language.enum';
import { Customer } from '../../../entities/customers/customer.entity';
import { ElectronicInvoiceOrder } from '../../../entities/electronic-invoicing/electronic-invoice-order.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { SalesOrderDetail } from '../../../entities/sales-orders/sales-order-detail.entity';
import { assertSalesOrderNotInGlobalInvoice, readXmlAttr } from '../../accounting/utils/global-invoice.util';
import { receivableGroupKey } from '../../accounting/utils/receivables.util';
import { isFiscalFlagOn } from '../../billing/utils/fiscal-tax-policy.util';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { fiveDigitPostalCode } from '../../electronic-invoicing/utils/advance-cfdi.util';
import {
  buildSelfInvoiceCfdiXml,
  formatCfdiFecha,
  SelfInvoiceCfdiLine,
} from '../../self-invoice/utils/self-invoice-cfdi-xml.util';
import { InvoiceRemissionsDto } from '../dto/remission.dto';
import { SalesOrderCreationSettingsService } from './sales-order-creation-settings.service';
import { SalesOrderPdfService } from './sales-order-pdf.service';
import { SalesOrderService } from './sales-order.service';

export const REMISSION_PDF_LABELS = { title: 'REMISIÓN', subtitle: 'Nota de remisión' };

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Remisión: la venta se entrega sin factura y después varias se facturan juntas. Los pagos se aplican en cobranza. */
@Injectable()
export class RemissionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly salesOrders: SalesOrderService,
    private readonly invoices: ElectronicInvoiceService,
    private readonly orderPdf: SalesOrderPdfService,
    private readonly settings: SalesOrderCreationSettingsService,
  ) {}

  /** Nota de remisión de una orden. */
  async pdf(tenantId: string, orderId: string): Promise<{ buffer: Buffer; fileName: string }> {
    await this.assertEnabled(tenantId);
    const order = await this.salesOrders.loadOrderForPdf(orderId, tenantId);
    if (!order) throw new NotFoundException('Orden de venta no encontrada');
    const buffer = await this.orderPdf.generatePdf(order, DocumentLanguage.ES, REMISSION_PDF_LABELS);
    return { buffer, fileName: `Remision-${order.folio}.pdf` };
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

      const fiscal = first.fiscal_configuration;
      const branch = first.billing_branch ?? first.warehouse?.billing_branch ?? null;
      const lugarExpedicion = fiveDigitPostalCode(branch?.postal_code);
      if (!fiscal?.rfc || !fiscal.fiscal_regime) throw new BadRequestException('A la razón social que factura le falta RFC o régimen.');
      if (!lugarExpedicion) throw new BadRequestException('La sucursal no tiene código postal.');
      const receptor = {
        rfc: customer.fiscal_rfc?.trim().toUpperCase() ?? '',
        nombre: customer.fiscal_razon_social?.trim().toUpperCase() ?? '',
        domicilioFiscal: fiveDigitPostalCode(customer.fiscal_postal_code),
        regimenFiscal: dto.regimen_fiscal || customer.fiscal_regimen || '',
        usoCfdi: dto.uso_cfdi,
      };
      const missing = [
        !receptor.rfc && 'RFC',
        !receptor.nombre && 'razón social',
        !receptor.domicilioFiscal && 'código postal fiscal',
        !receptor.regimenFiscal && 'régimen fiscal',
      ].filter(Boolean);
      if (missing.length) throw new BadRequestException(`Al cliente le falta: ${missing.join(', ')}.`);
      if (dto.metodo_pago === 'PUE' && (!dto.forma_pago || dto.forma_pago === '99')) {
        throw new BadRequestException('Indica con qué se paga.');
      }

      const serie = 'REM';
      const xml = buildSelfInvoiceCfdiXml({
        serie,
        folio: first.folio,
        fecha: formatCfdiFecha(new Date()),
        formaPago: dto.metodo_pago === 'PPD' ? '99' : dto.forma_pago!,
        metodoPago: dto.metodo_pago,
        lugarExpedicion,
        currency: 'MXN',
        emisor: { rfc: fiscal.rfc, nombre: fiscal.razon_social.trim().toUpperCase(), regimenFiscal: fiscal.fiscal_regime },
        receptor,
        lines: orders.flatMap((order) =>
          remissionLines(order, isFiscalFlagOn(fiscal.iva_enabled, true), isFiscalFlagOn(fiscal.ieps_enabled, true)),
        ),
      });
      const total = Number(readXmlAttr(xml.replace(/SubTotal="[^"]*"/, ''), 'Total')) || 0;
      const expected = round(orders.reduce((sum, order) => sum + Number(order.total), 0));
      if (Math.abs(total - expected) > Math.max(1, orders.length * 0.1)) {
        throw new BadRequestException(
          `La suma de las remisiones ($${expected.toFixed(2)}) no coincide con la factura ($${total.toFixed(2)}). Revisa los productos.`,
        );
      }

      const invoice = await this.invoices.stamp(tenantId, userId, {
        fiscal_configuration_id: fiscal.id,
        source_module: 'sales_orders',
        source_id: first.id,
        xml,
        rfc_receptor: receptor.rfc,
        receptor_nombre: receptor.nombre,
        subtotal: Number(readXmlAttr(xml, 'SubTotal')) || 0,
        total,
        currency: 'MXN',
        series: serie,
        folio: first.folio,
        tipo_comprobante: 'I',
        metadata: {
          customer_id: customer.id,
          sales_order_folio: first.folio,
          grouped_order_ids: orders.map((order) => order.id),
        },
      });
      await this.dataSource.getRepository(ElectronicInvoiceOrder).insert(
        orders.map((order) => ({
          tenant_id: tenantId,
          electronic_invoice_id: invoice.id,
          sales_order_id: order.id,
          amount: String(order.total),
        })),
      );
      return {
        id: invoice.id,
        sales_order_id: first.id,
        folio: `${serie}-${first.folio}`,
        uuid: invoice.uuid,
        total,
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

/** Conceptos de una remisión; el folio va como identificación de cada renglón. */
export function remissionLines(order: SalesOrder, ivaOn: boolean, iepsOn: boolean): SelfInvoiceCfdiLine[] {
  const lines = (order.line_items ?? []).filter((line) => Number(line.quantity) > 0);
  const gross = lines.reduce((sum, line) => sum + Number(line.quantity) * Number(line.unit_price), 0);
  const discount = Number(order.global_discount_amount) || 0;
  return lines.map((line: SalesOrderDetail) => {
    const price = Number(line.unit_price) || 0;
    const share = gross > 0 ? (price / gross) * discount : 0;
    return {
      identifier: order.folio,
      description:
        line.custom_description?.trim() || line.product?.invoice_description?.trim() || line.product?.name || 'PRODUCTO',
      quantity: Number(line.quantity),
      unitPrice: price,
      discountUnit: (Number(line.discount_unit) || 0) + share,
      ivaPercentage: ivaOn ? Number(line.iva_percentage) || 0 : 0,
      iepsPercentage: iepsOn ? Number(line.ieps_percentage) || 0 : 0,
      satClave: line.product?.sat_clave,
      uomName: line.product_uom?.uom?.name,
    };
  });
}
