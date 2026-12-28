import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Customer } from '../../../entities/customers/customer.entity';
import { fiveDigitPostalCode } from '../../electronic-invoicing/utils/advance-cfdi.util';
import { getTodayDateString } from '../../pos-shifts/utils/unclosed-shift-alert';
import { QueryPaymentApplicationDto } from '../dto/receivables.dto';
import { buildApplicationCompanies, previousMonthStart } from '../utils/payment-application.util';
import { ReceivablesService } from './receivables.service';

/**
 * Aplicar pagos: quién debe por razón social y sus facturas y remisiones de todas las sucursales.
 * Remisión es toda venta sin factura. Las ya pagadas siguen saliendo mientras falte facturarlas.
 */
@Injectable()
export class PaymentApplicationService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly receivables: ReceivablesService,
  ) {}

  async companies(tenantId: string, query: QueryPaymentApplicationDto) {
    const today = getTodayDateString();
    const { documents, parties } = await this.receivables.documents(tenantId, {
      fiscalConfigurationId: query.fiscal_configuration_id,
      cutDate: today,
      uninvoicedSince: previousMonthStart(today),
    });
    return { companies: buildApplicationCompanies(documents, parties, today, query.search) };
  }

  async documents(tenantId: string, customerId: number, query: QueryPaymentApplicationDto) {
    const today = getTodayDateString();
    const customerIds = await this.receivables.relatedCustomers(tenantId, customerId, 'company');
    const [{ documents, parties }, customer] = await Promise.all([
      this.receivables.documents(tenantId, {
        fiscalConfigurationId: query.fiscal_configuration_id,
        customerIds,
        cutDate: today,
        uninvoicedSince: previousMonthStart(today),
      }),
      this.dataSource.getRepository(Customer).findOneOrFail({ where: { id: customerId, tenant_id: tenantId } }),
    ]);
    const open = documents.filter((document) => document.balance > 0.009 || !document.invoice);
    const toWeigh = await this.toWeigh(tenantId, open.filter((document) => !document.invoice).map((document) => document.sales_order_id));
    return {
      customer: {
        id: customer.id,
        name: customer.fiscal_razon_social?.trim() || customer.company_name || [customer.name, customer.lastname].filter(Boolean).join(' '),
        razon_social: customer.fiscal_razon_social?.trim() || null,
        rfc: customer.fiscal_rfc?.trim().toUpperCase() || null,
        postal_code: fiveDigitPostalCode(customer.fiscal_postal_code) || null,
        regimen: customer.fiscal_regimen ?? null,
      },
      documents: open.map(({ movements: _movements, ...document }) => ({
        ...document,
        branch: parties.get(document.customer_id)!.code,
        to_weigh: toWeigh.has(document.sales_order_id),
      })),
    };
  }

  /** Órdenes con productos sin kilos capturados: todavía no se pueden facturar. */
  private async toWeigh(tenantId: string, ids: string[]): Promise<Set<string>> {
    if (!ids.length) return new Set();
    const rows: Array<{ id: string }> = await this.dataSource.query(
      `SELECT DISTINCT so.id FROM inv_s_sales_orders so
         INNER JOIN inv_s_sales_order_details d ON d.sales_order_id = so.id
        WHERE so.tenant_id = ? AND so.id IN (?) AND d.quantity <= 0`,
      [tenantId, ids],
    );
    return new Set(rows.map((row) => row.id));
  }
}
