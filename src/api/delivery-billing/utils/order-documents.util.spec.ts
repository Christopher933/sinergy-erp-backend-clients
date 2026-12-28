import { currentDocument, invoiceKind, OrderDocumentView, orderTerms, withSeriesAndFolio } from './order-documents.util';
import { documentSummary } from './driver-sheets-pdf.util';

const doc = (kind: OrderDocumentView['kind'], folio: string) => ({ kind, folio }) as OrderDocumentView;

describe('folios por documento', () => {
  it('cambia serie y folio solo en el comprobante', () => {
    const xml = '<?xml version="1.0"?>\n<cfdi:Comprobante Version="4.0" Serie="VTI" Folio="OSV-1" MetodoPago="PPD"><cfdi:X Folio="Z"/></cfdi:Comprobante>';
    expect(withSeriesAndFolio(xml, 'CR', '201202')).toContain('<cfdi:Comprobante Serie="CR" Folio="201202" Version="4.0" MetodoPago="PPD"><cfdi:X Folio="Z"/>');
    expect(withSeriesAndFolio('<cfdi:Comprobante Version="4.0">', 'CN', '1')).toBe('<cfdi:Comprobante Serie="CN" Folio="1" Version="4.0">');
  });

  it('PUE es contado; PPD depende de las condiciones', () => {
    const xml = (method: string) => `<cfdi:Comprobante MetodoPago="${method}">`;
    expect(invoiceKind(xml('PUE'), 'credit')).toBe('CN');
    expect(invoiceKind(xml('PPD'), 'credit')).toBe('CR');
    expect(invoiceKind(xml('PPD'), 'cash')).toBe('CN');
  });

  it('lo indicado en la orden manda sobre el crédito del cliente', () => {
    expect(orderTerms({ delivery_payment: 'cash' }, true)).toBe('cash');
    expect(orderTerms({}, true)).toBe('credit');
    expect(orderTerms({}, false)).toBe('cash');
  });

  it('la factura sustituye a la remisión como documento de la entrega', () => {
    expect(currentDocument([doc('RE', 'RE-1'), doc('CR', 'CR-9')])?.folio).toBe('CR-9');
    expect(currentDocument([doc('RE', 'RE-1')])?.folio).toBe('RE-1');
    expect(currentDocument([])).toBeNull();
  });

  it('resume cuántos lleva el chofer', () => {
    expect(documentSummary(['CN', 'CR', 'CR', 'RE', 'RE'])).toBe('3 facturas (1 contado, 2 crédito) · 2 remisiones');
    expect(documentSummary(['CR'])).toBe('1 factura a crédito');
  });
});
