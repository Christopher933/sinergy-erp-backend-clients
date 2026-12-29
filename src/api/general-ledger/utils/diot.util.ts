import type { LedgerTaxDetail } from '../../../entities/general-ledger/ledger-entry-document.entity';
import { round2 } from './ledger-postings.util';

export interface DiotDocument {
  rfc: string | null;
  name: string | null;
  folio: string | null;
  tax_detail: LedgerTaxDetail;
}

export interface DiotVendor extends Omit<LedgerTaxDetail, 'foreign'> {
  rfc: string;
  name: string;
  documents: number;
}

export interface DiotIssue {
  name: string;
  folio: string | null;
  reason: string;
}

export interface Diot {
  vendors: DiotVendor[];
  issues: DiotIssue[];
  /** IVA pagado de los proveedores que sí entran al archivo. */
  vat: number;
}

const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;
const GLOBAL_RFC = 'XAXX010101000';
const FOREIGN_RFC = 'XEXX010101000';
export const DIOT_FIELDS = 54;
const AMOUNTS = ['base_16', 'base_8', 'base_0', 'exempt', 'vat_16', 'vat_8', 'vat_withheld'] as const;

export const isRfc = (value: string | null | undefined): value is string => RFC.test(value ?? '');

/** Suma lo pagado por proveedor y tipo de operación. Lo que no puede ir en el archivo sale con su motivo. */
export function buildDiot(documents: DiotDocument[]): Diot {
  const vendors = new Map<string, DiotVendor>();
  const issues: DiotIssue[] = [];
  for (const document of documents) {
    const name = document.name ?? 'Proveedor sin nombre';
    const rfc = (document.rfc ?? '').trim().toUpperCase();
    if (document.tax_detail.foreign || rfc === FOREIGN_RFC) {
      issues.push({ name, folio: document.folio, reason: 'Proveedor extranjero: captúralo en el portal con su pedimento' });
      continue;
    }
    if (!isRfc(rfc)) {
      issues.push({ name, folio: document.folio, reason: rfc ? `El RFC ${rfc} no es válido` : 'Falta su RFC' });
      continue;
    }
    // Proveedor global: el SAT solo admite el tipo de operación 87.
    const operation = rfc === GLOBAL_RFC ? '87' : document.tax_detail.operation;
    const key = `${rfc}|${operation}`;
    let vendor = vendors.get(key);
    if (!vendor) {
      vendor = {
        rfc,
        name,
        operation,
        documents: 0,
        base_16: 0,
        base_8: 0,
        base_0: 0,
        exempt: 0,
        vat_16: 0,
        vat_8: 0,
        vat_withheld: 0,
      };
      vendors.set(key, vendor);
    }
    vendor.documents++;
    for (const field of AMOUNTS) vendor[field] = round2(vendor[field] + Number(document.tax_detail[field] ?? 0));
  }
  const list = [...vendors.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return { vendors: list, issues, vat: round2(list.reduce((sum, row) => sum + row.vat_16 + row.vat_8, 0)) };
}

/**
 * Archivo de carga de la DIOT, ejercicios 2025 en adelante: 54 campos separados por «|», sin decimales.
 * Orden según el instructivo del SAT de enero de 2025. La tasa del 8% va en región fronteriza norte.
 */
export function diotText(diot: Diot): string {
  return diot.vendors
    .map((vendor) => {
      const fields = Array<string>(DIOT_FIELDS).fill('');
      const put = (position: number, amount: number) => {
        const whole = Math.round(amount);
        if (whole > 0) fields[position - 1] = String(whole);
      };
      fields[0] = vendor.rfc === GLOBAL_RFC ? '15' : '04';
      fields[1] = vendor.operation;
      fields[2] = vendor.rfc;
      put(8, vendor.base_8);
      put(12, vendor.base_16);
      put(18, vendor.vat_8);
      put(22, vendor.vat_16);
      put(48, vendor.vat_withheld);
      put(50, vendor.exempt);
      put(51, vendor.base_0);
      fields[53] = '01';
      return fields.join('|');
    })
    .join('\r\n');
}
