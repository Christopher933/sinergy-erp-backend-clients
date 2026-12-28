import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { DataSource } from 'typeorm';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { labelFormaPago } from '../../electronic-invoicing/utils/cfdi-catalog-labels';
import { normalizeCfdiXml, parseCfdiXmlForPdf } from '../../electronic-invoicing/utils/cfdi-xml.parser';
import { readPaymentComplement } from '../../electronic-invoicing/utils/payment-cfdi.util';
import { DownloadComplementsDto, QueryComplementsDto } from '../dto/receivables.dto';
import {
  complementAmount,
  complementDocuments,
  complementFileName,
  complementFolder,
  ComplementRow,
  complementState,
  matchesComplement,
} from '../utils/payment-complements.util';

/** Tope por consulta y por ZIP: más que esto tarda demasiado en bajar. */
const MAX_ROWS = 1000;
const PDF_BATCH = 10;

interface StoredComplement extends ComplementRow {
  xml: string;
}

/** Todos los CEP timbrados, vengan de cobranza, de caja o de la orden. Los datos salen del XML. */
@Injectable()
export class PaymentComplementsService {
  private readonly logger = new Logger(PaymentComplementsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly invoices: ElectronicInvoiceService,
  ) {}

  async list(tenantId: string, query: QueryComplementsDto): Promise<{ has_more: boolean; complements: ComplementRow[] }> {
    const { rows, hasMore } = await this.find(tenantId, query);
    return { has_more: hasMore, complements: rows.map(({ xml: _xml, ...row }) => row) };
  }

  async download(tenantId: string, dto: DownloadComplementsDto): Promise<{ buffer: Buffer; filename: string; type: string }> {
    const found = await this.find(tenantId, dto);
    if (found.hasMore) throw new BadRequestException(`Son más de ${MAX_ROWS} complementos. Acorta el periodo.`);
    const wanted = dto.ids?.length ? new Set(dto.ids) : null;
    const rows = wanted ? found.rows.filter((row) => wanted.has(row.id)) : found.rows;
    if (!rows.length) throw new BadRequestException('No hay complementos para descargar en este periodo.');

    const name = `complementos-${dto.date_from}-a-${dto.date_to}`;
    const report = await buildComplementsWorkbook(rows, dto.date_from, dto.date_to);
    if (dto.content === 'excel') {
      return { buffer: report, filename: `${name}.xlsx`, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
    }

    const zip = new JSZip();
    const manyIssuers = new Set(rows.map((row) => row.issuer_rfc)).size > 1;
    const path = (row: ComplementRow, kind: 'PDF' | 'XML') =>
      `${complementFolder(row, manyIssuers, kind)}/${complementFileName(row)}.${kind.toLowerCase()}`;
    if (dto.content !== 'pdf') {
      for (const row of rows) zip.file(path(row, 'XML'), row.xml);
    }
    if (dto.content !== 'xml') {
      const missing: string[] = [];
      for (let index = 0; index < rows.length; index += PDF_BATCH) {
        await Promise.all(
          rows.slice(index, index + PDF_BATCH).map(async (row) => {
            const pdf = await this.pdf(tenantId, row.id);
            if (pdf) zip.file(path(row, 'PDF'), pdf);
            else missing.push(`${row.folio} · ${row.customer} · ${row.uuid ?? ''}`);
          }),
        );
      }
      if (missing.length) zip.file('PDF que faltaron.txt', `No se pudo leer el PDF de:\r\n${missing.sort().join('\r\n')}\r\n`);
    }
    if (dto.content === 'all') zip.file('Relación de complementos.xlsx', report);
    return {
      buffer: await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 3 } }),
      filename: `${name}${dto.content === 'all' ? '' : `-${dto.content}`}.zip`,
      type: 'application/zip',
    };
  }

  /** El PDF guardado; si nunca se generó, se genera. */
  private async pdf(tenantId: string, id: string): Promise<Buffer | null> {
    try {
      return await this.invoices.readPdfBuffer(id, tenantId);
    } catch {
      try {
        await this.invoices.getPdfDownload(id, tenantId);
        return await this.invoices.readPdfBuffer(id, tenantId);
      } catch (error) {
        this.logger.warn(`Sin PDF del complemento ${id}: ${error instanceof Error ? error.message : error}`);
        return null;
      }
    }
  }

  private async find(tenantId: string, query: QueryComplementsDto): Promise<{ rows: StoredComplement[]; hasMore: boolean }> {
    if (query.date_from > query.date_to) throw new BadRequestException('La fecha inicial es mayor que la final.');
    // La fecha que vale es la del XML; en la base se busca con un día de margen por la zona horaria.
    const stored: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT ei.id, ei.uuid, ei.series, ei.folio, ei.rfc_emisor, ei.rfc_receptor, ei.receptor_nombre, ei.stamp_status, ei.sat_status,
              ei.xml_stamped, JSON_UNQUOTE(JSON_EXTRACT(ei.metadata, '$.finkok_environment')) AS environment
         FROM electronic_invoices ei
        WHERE ei.tenant_id = ? AND ei.tipo_comprobante = 'P'
          AND ei.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error', 'cancelled') AND ei.xml_stamped IS NOT NULL
          AND COALESCE(ei.stamped_at, ei.created_at) >= DATE_SUB(?, INTERVAL 1 DAY)
          AND COALESCE(ei.stamped_at, ei.created_at) < DATE_ADD(?, INTERVAL 2 DAY)
          ${query.fiscal_configuration_id ? 'AND ei.fiscal_configuration_id = ?' : ''}
        ORDER BY COALESCE(ei.stamped_at, ei.created_at) DESC LIMIT ${MAX_ROWS + 1}`,
      [tenantId, query.date_from, query.date_to, ...(query.fiscal_configuration_id ? [query.fiscal_configuration_id] : [])],
    );
    const rows = stored
      .slice(0, MAX_ROWS)
      .map((row) => this.toRow(row))
      .filter((row) => {
        const day = row.issued_at.slice(0, 10);
        if (day < query.date_from || day > query.date_to) return false;
        if (query.state && (row.state === 'cancelled') !== (query.state === 'cancelled')) return false;
        return matchesComplement(row, query.search ?? '');
      })
      .sort((a, b) => b.issued_at.localeCompare(a.issued_at));
    return { rows, hasMore: stored.length > MAX_ROWS };
  }

  private toRow(row: Record<string, any>): StoredComplement {
    const xml = normalizeCfdiXml(row.xml_stamped);
    const cfdi = parseCfdiXmlForPdf(xml);
    const payments = readPaymentComplement(xml);
    return {
      id: row.id,
      issued_at: cfdi.fecha,
      folio: [row.series, row.folio].filter(Boolean).join('-') || String(row.uuid ?? '').slice(0, 8),
      uuid: row.uuid,
      issuer_rfc: row.rfc_emisor,
      customer: row.receptor_nombre || cfdi.receptor.nombre || row.rfc_receptor,
      rfc: row.rfc_receptor,
      payment_date: payments.map((payment) => payment.fecha.slice(0, 10)).sort().at(-1) ?? '',
      methods: [...new Set(payments.map((payment) => payment.formaPago).filter(Boolean))],
      reference: [...new Set(payments.map((payment) => payment.operacion).filter(Boolean))].join(', '),
      ...complementAmount(payments),
      state: complementState(row.stamp_status, row.sat_status),
      demo: row.environment === 'demo',
      documents: complementDocuments(payments),
      xml,
    };
  }
}

const STATE_LABEL = { live: 'Vigente', cancelling: 'Cancelación en proceso', cancelled: 'Cancelado' };
const excelDay = (day: string) => (day ? new Date(`${day.slice(0, 10)}T00:00:00Z`) : null);

/** Relación para el contador: un renglón por complemento y otra hoja con cada factura que cubre. */
export async function buildComplementsWorkbook(rows: ComplementRow[], from: string, to: string): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const summary = workbook.addWorksheet('Complementos', { views: [{ state: 'frozen', ySplit: 1 }] });
  const demo = rows.some((row) => row.demo);
  summary.columns = [
    { header: 'Emisión', width: 12, style: { numFmt: 'mmm d yy' } },
    { header: 'Complemento', width: 20 },
    { header: 'Cliente', width: 44 },
    { header: 'RFC', width: 16 },
    { header: 'Fecha de pago', width: 14, style: { numFmt: 'mmm d yy' } },
    { header: 'Forma de pago', width: 32 },
    { header: 'Referencia', width: 20 },
    { header: 'Importe', width: 14, style: { numFmt: '#,##0.00' } },
    { header: 'Moneda', width: 9 },
    { header: 'Facturas', width: 34 },
    { header: 'Estado', width: 22 },
    { header: 'UUID', width: 40 },
    { header: 'RFC emisor', width: 16 },
    ...(demo ? [{ header: 'Ambiente', width: 22 }] : []),
  ];
  const detail = workbook.addWorksheet('Facturas pagadas', { views: [{ state: 'frozen', ySplit: 1 }] });
  detail.columns = [
    { header: 'Complemento', width: 20 },
    { header: 'Cliente', width: 44 },
    { header: 'Factura', width: 22 },
    { header: 'Parcialidad', width: 11 },
    { header: 'Pagado', width: 14, style: { numFmt: '#,##0.00' } },
    { header: 'Saldo', width: 14, style: { numFmt: '#,##0.00' } },
    { header: 'Moneda', width: 9 },
    { header: 'UUID de la factura', width: 40 },
    { header: 'Estado', width: 22 },
  ];
  for (const row of rows) {
    summary.addRow([
      excelDay(row.issued_at),
      row.folio,
      row.customer,
      row.rfc,
      excelDay(row.payment_date),
      row.methods.map((method) => labelFormaPago(method)).join(', '),
      row.reference,
      row.amount,
      row.currency,
      row.documents.map((item) => item.folio).join(', '),
      STATE_LABEL[row.state],
      row.uuid,
      row.issuer_rfc,
      ...(demo ? [row.demo ? 'Demo, sin validez' : 'Producción'] : []),
    ]);
    for (const item of row.documents) {
      detail.addRow([row.folio, row.customer, item.folio, item.installment, item.paid, item.balance, item.currency, item.uuid, STATE_LABEL[row.state]]);
    }
  }
  for (const sheet of [summary, detail]) {
    sheet.eachRow((row, index) => {
      row.font = { name: 'Arial', size: 10, bold: index === 1 };
    });
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columnCount } };
  }
  workbook.title = `Complementos de pago ${from} a ${to}`;
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
