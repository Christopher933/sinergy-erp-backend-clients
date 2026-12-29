import { BillingBranch } from '../../../entities/billing/billing-branch.entity';
import { FiscalConfiguration } from '../../../entities/billing/fiscal-configuration.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';

/** Orden inventada para la muestra: solo la razón social y su sucursal son reales. */
export function sampleOrder(fiscal: FiscalConfiguration, branch: BillingBranch | null): SalesOrder {
  const line = (name: string, quantity: number, unit_price: number, sat_clave: string, notes: string | null = null) => ({
    quantity,
    unit_price,
    discount_percentage: 0,
    iva_unit: 0,
    ieps_unit: 0,
    notes,
    product: { name, sat_clave },
    product_uom: { uom: { name: 'Kilo' } },
  });
  return {
    folio: 'OSV-000000',
    fiscal_configuration: fiscal,
    billing_branch: branch,
    warehouse: null,
    creator: { first_name: 'Vendedor', last_name: '' },
    customer: {
      name: 'SUCURSAL CENTRO',
      company_name: 'CLIENTE DE EJEMPLO',
      fiscal_razon_social: 'CLIENTE DE EJEMPLO',
      fiscal_rfc: 'XAXX010101000',
      fiscal_street: 'Calle Uno',
      fiscal_exterior_number: '100',
      fiscal_colonia: 'Centro',
      fiscal_city: branch?.city ?? '',
      fiscal_state: branch?.state ?? '',
    },
    line_items: [
      line('PRODUCTO UNO', 2, 110, '50171548'),
      line('PRODUCTO DOS', 5.5, 24, '50401700', 'Nota del producto'),
    ],
    expected_delivery_date: new Date(),
    created_at: new Date(),
    payment_status: 'Pendiente',
    currency: 'MXN',
    subtotal: 352,
    discount_total: 0,
    global_discount_amount: 0,
    iva_total: 0,
    ieps_total: 0,
    total: 352,
    notes: null,
  } as unknown as SalesOrder;
}
