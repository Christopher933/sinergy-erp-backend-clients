import { BadRequestException } from '@nestjs/common';
import { Customer } from '../../../entities/customers/customer.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { SalesOrderDetail } from '../../../entities/sales-orders/sales-order-detail.entity';
import { readXmlAttr } from '../../accounting/utils/global-invoice.util';
import { isFiscalFlagOn } from '../../billing/utils/fiscal-tax-policy.util';
import { fiveDigitPostalCode } from '../../electronic-invoicing/utils/advance-cfdi.util';
import {
  buildSelfInvoiceCfdiXml,
  formatCfdiFecha,
  SelfInvoiceCfdiLine,
} from '../../self-invoice/utils/self-invoice-cfdi-xml.util';

export interface OrdersInvoiceInput {
  /** Con line_items, product, product_uom.uom, fiscal_configuration y sucursal. */
  orders: SalesOrder[];
  customer: Customer;
  serie: string;
  uso_cfdi: string;
  metodo_pago: 'PUE' | 'PPD';
  forma_pago?: string;
  regimen_fiscal?: string;
  /** Sale a público en general aunque el cliente tenga RFC. */
  as_public?: boolean;
}

export interface OrdersInvoice {
  xml: string;
  receptor: { rfc: string; nombre: string };
  subtotal: number;
  total: number;
}

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

const PUBLIC_RFC = 'XAXX010101000';

/** Público en general: no necesita datos fiscales propios. */
export function isPublicCustomer(customer: Partial<Customer> | null | undefined): boolean {
  return customer?.fiscal_rfc?.trim().toUpperCase() === PUBLIC_RFC;
}

/** Datos fiscales que faltan al cliente para poder facturarle. */
export function missingFiscalData(customer: Partial<Customer> | null | undefined, regimen?: string): string[] {
  if (isPublicCustomer(customer)) return [];
  return [
    !customer?.fiscal_rfc?.trim() && 'RFC',
    !customer?.fiscal_razon_social?.trim() && 'razón social',
    !fiveDigitPostalCode(customer?.fiscal_postal_code) && 'código postal fiscal',
    !(regimen || customer?.fiscal_regimen) && 'régimen fiscal',
  ].filter((value): value is string => !!value);
}

/** Factura (sin timbrar) de una o varias órdenes de la misma razón social. */
export function buildOrdersInvoice(input: OrdersInvoiceInput): OrdersInvoice {
  const { orders, customer } = input;
  const [first] = orders;
  const fiscal = first.fiscal_configuration;
  const branch = first.billing_branch ?? first.warehouse?.billing_branch ?? null;
  const lugarExpedicion = fiveDigitPostalCode(branch?.postal_code);
  if (!fiscal?.rfc || !fiscal.fiscal_regime) throw new BadRequestException('A la razón social que factura le falta RFC o régimen.');
  if (!lugarExpedicion) throw new BadRequestException('La sucursal no tiene código postal.');
  const isPublic = !!input.as_public || isPublicCustomer(customer);
  const missing = isPublic ? [] : missingFiscalData(customer, input.regimen_fiscal);
  if (missing.length) throw new BadRequestException(`Al cliente le falta: ${missing.join(', ')}.`);
  if (input.metodo_pago === 'PUE' && (!input.forma_pago || input.forma_pago === '99')) {
    throw new BadRequestException('Indica con qué se paga.');
  }
  if (isPublic && input.metodo_pago === 'PPD') {
    throw new BadRequestException('Al público en general solo se le factura con el pago definido: efectivo o transferencia.');
  }
  const fecha = formatCfdiFecha(new Date());
  const receptor = isPublic
    ? { rfc: PUBLIC_RFC, nombre: 'PUBLICO EN GENERAL', domicilioFiscal: lugarExpedicion, regimenFiscal: '616', usoCfdi: 'S01' }
    : {
        rfc: customer.fiscal_rfc!.trim().toUpperCase(),
        nombre: customer.fiscal_razon_social!.trim().toUpperCase(),
        domicilioFiscal: fiveDigitPostalCode(customer.fiscal_postal_code)!,
        regimenFiscal: input.regimen_fiscal || customer.fiscal_regimen!,
        usoCfdi: input.uso_cfdi,
      };
  const xml = buildSelfInvoiceCfdiXml({
    serie: input.serie,
    folio: first.folio,
    fecha,
    formaPago: input.metodo_pago === 'PPD' ? '99' : input.forma_pago!,
    metodoPago: input.metodo_pago,
    lugarExpedicion,
    currency: 'MXN',
    informacionGlobal: isPublic ? { periodicidad: '01', meses: fecha.slice(5, 7), anio: fecha.slice(0, 4) } : null,
    emisor: { rfc: fiscal.rfc, nombre: fiscal.razon_social.trim().toUpperCase(), regimenFiscal: fiscal.fiscal_regime },
    receptor,
    lines: orders.flatMap((order) =>
      remissionLines(order, isFiscalFlagOn(fiscal.iva_enabled, true), isFiscalFlagOn(fiscal.ieps_enabled, true)),
    ),
  });
  const total = Number(readXmlAttr(xml.replace(/SubTotal="[^"]*"/, ''), 'Total')) || 0;
  const expected = round(orders.reduce((sum, order) => sum + Number(order.total), 0));
  if (Math.abs(total - expected) > Math.max(1, orders.length * 0.1)) {
    const what = orders.length > 1 ? 'La suma de las remisiones' : 'El total de la orden';
    throw new BadRequestException(
      `${what} ($${expected.toFixed(2)}) no coincide con la factura ($${total.toFixed(2)}). Revisa los productos.`,
    );
  }
  return { xml, receptor, subtotal: Number(readXmlAttr(xml, 'SubTotal')) || 0, total };
}

/** Conceptos de una orden; el folio va como identificación de cada renglón. */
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
