import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Customer } from '../../../entities/customers/customer.entity';
import { fiveDigitPostalCode } from '../../electronic-invoicing/utils/advance-cfdi.util';
import { getTodayDateString } from '../../pos-shifts/utils/unclosed-shift-alert';
import { QueryPaymentApplicationDto } from '../dto/receivables.dto';
import { loadOrderDocuments, OrderDocumentView } from '../../delivery-billing/utils/order-documents.util';
import { ReceivableDocument } from '../utils/receivables.util';
import { buildApplicationCompanies, isApplicationDocument, previousMonthStart } from '../utils/payment-application.util';
import { OrderDocumentService } from '../../sales-orders/services/order-document.service';
import { ReceivablesService } from './receivables.service';

/**
 * Dos listas por razón social, con todas sus sucursales: facturas con saldo (Aplicar pagos) o
 * remisiones por facturar. Remisión es toda venta sin factura; las ya pagadas siguen saliendo
 * mientras falte facturarlas. Una remisión nunca aparece en Aplicar pagos.
 */
@Injectable()
export class PaymentApplicationService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly receivables: ReceivablesService,
    private readonly orderDocuments: OrderDocumentService,
  ) {}

  async companies(tenantId: string, query: QueryPaymentApplicationDto) {
    const today = getTodayDateString();
    const { documents, parties } = await this.receivables.documents(tenantId, {
      fiscalConfigurationId: query.fiscal_configuration_id,
      cutDate: today,
      uninvoicedSince: query.kind === 'remission' ? previousMonthStart(today) : undefined,
    });
    const listed = query.kind === 'remission' ? await this.onlyRemissions(tenantId, documents) : documents;
    return { companies: buildApplicationCompanies(listed, parties, today, query.search, query.kind) };
  }

  async documents(tenantId: string, customerId: number, query: QueryPaymentApplicationDto) {
    const today = getTodayDateString();
    const customerIds = await this.receivables.relatedCustomers(tenantId, customerId, 'company');
    const [{ documents, parties }, customer] = await Promise.all([
      this.receivables.documents(tenantId, {
        fiscalConfigurationId: query.fiscal_configuration_id,
        customerIds,
        cutDate: today,
        uninvoicedSince: query.kind === 'remission' ? previousMonthStart(today) : undefined,
      }),
      this.dataSource.getRepository(Customer).findOneOrFail({ where: { id: customerId, tenant_id: tenantId } }),
    ]);
    const candidates = documents.filter((document) => isApplicationDocument(document, query.kind ?? 'invoice'));
    const open = query.kind === 'remission' ? await this.onlyRemissions(tenantId, candidates) : candidates;
    const ids = open.map((document) => document.sales_order_id);
    const [toWeigh, folios] = await Promise.all([
      query.kind === 'remission' ? this.toWeigh(tenantId, ids) : new Set<string>(),
      loadOrderDocuments(this.dataSource, tenantId, ids),
    ]);
    return {
      customer: {
        id: customer.id,
        name: customer.fiscal_razon_social?.trim() || customer.company_name || [customer.name, customer.lastname].filter(Boolean).join(' '),
        razon_social: customer.fiscal_razon_social?.trim() || null,
        rfc: customer.fiscal_rfc?.trim().toUpperCase() || null,
        postal_code: fiveDigitPostalCode(customer.fiscal_postal_code) || null,
        regimen: customer.fiscal_regimen ?? null,
      },
      /** Órdenes sin factura que no han salido: todavía no son remisión. */
      not_out: candidates.length - open.length,
      documents: open.map(({ movements: _movements, ...document }) => ({
        ...document,
        ...documentTag(document, folios.get(document.sales_order_id)),
        branch: parties.get(document.customer_id)!.code,
        to_weigh: toWeigh.has(document.sales_order_id),
      })),
    };
  }

  /**
   * Con folios por serie, remisión es la que tiene RE; una orden que no ha salido todavía puede ser factura.
   * Toda entregada recibe su RE aquí, aunque nadie la haya pasado por Facturación. Sin folios, toda venta sin factura.
   */
  private async onlyRemissions(tenantId: string, documents: ReceivableDocument[]): Promise<ReceivableDocument[]> {
    const pending = documents.filter((document) => !document.invoice);
    if (!(await this.orderDocuments.usesFolios(tenantId))) return pending;
    const ids = pending.map((document) => document.sales_order_id);
    await this.orderDocuments.numberRemissions(tenantId, ids);
    const folios = await loadOrderDocuments(this.dataSource, tenantId, ids);
    return pending.filter((document) => folios.get(document.sales_order_id)?.some((view) => view.kind === 'RE'));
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

/** Serie y folio propios (CN, CR, RE). Las facturas anteriores a las series se clasifican por su método y crédito. */
export function documentTag(
  document: Pick<ReceivableDocument, 'invoice_id' | 'payment_method' | 'is_credit'>,
  views: OrderDocumentView[] = [],
): { document_kind: string | null; document_folio: string | null } {
  const own = document.invoice_id
    ? views.find((view) => view.id && view.electronic_invoice_id === document.invoice_id)
    : views.find((view) => view.kind === 'RE');
  if (own) return { document_kind: own.kind, document_folio: own.folio };
  if (!document.invoice_id) return { document_kind: null, document_folio: null };
  return { document_kind: document.payment_method === 'PPD' && document.is_credit ? 'CR' : 'CN', document_folio: null };
}
