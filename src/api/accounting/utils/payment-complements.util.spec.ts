import { complementAmount, complementFileName, complementFolder, ComplementRow, complementState, matchesComplement } from './payment-complements.util';

const row = {
  id: 'id',
  issued_at: '2026-12-23T13:38:00',
  folio: 'CP-PAG-00001',
  uuid: '1EAC1C6D-4526',
  issuer_rfc: 'AAA',
  customer: 'FERRAT INMOBILIARIA MÉXICO',
  rfc: 'FIN150408L83',
  reference: 'SPEI 9',
  state: 'live',
  documents: [{ uuid: 'F1', folio: 'VTI-OSV-000129', installment: 1, paid: 1, balance: 0, currency: 'MXN' }],
} as ComplementRow;
const payment = (monto: string, moneda: string, tipoCambio = '1') => ({ monto, moneda, tipoCambio, documentos: [] }) as any;

describe('complementos de pago', () => {
  it('suma en su moneda y pasa a pesos cuando se mezclan', () => {
    expect(complementAmount([payment('10.10', 'USD', '17'), payment('0.20', 'USD', '17')])).toEqual({ amount: 10.3, currency: 'USD' });
    expect(complementAmount([payment('10', 'USD', '17.5'), payment('100', 'MXN')])).toEqual({ amount: 275, currency: 'MXN' });
  });

  it('busca por cliente sin acentos y por la factura que cubre', () => {
    expect(matchesComplement(row, 'mexico')).toBe(true);
    expect(matchesComplement(row, 'osv-000129')).toBe(true);
    expect(matchesComplement(row, 'otro')).toBe(false);
  });

  it('separa cancelados y empresas en el ZIP', () => {
    expect(complementFileName(row)).toBe('2026-12-23_CP-PAG-00001_FIN150408L83_1EAC1C6D');
    expect(complementFolder(row, false, 'PDF')).toBe('PDF');
    expect(complementFolder({ ...row, state: 'cancelled' }, true, 'XML')).toBe('AAA/Cancelados/XML');
    expect(complementState('cancel_error', 'Vigente')).toBe('live');
    expect(complementState('stamped', 'Cancelado')).toBe('cancelled');
  });
});
