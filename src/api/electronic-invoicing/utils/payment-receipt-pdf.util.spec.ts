import { receiptDate, timbreOriginalString } from './payment-receipt-pdf.util';

describe('recibo electrónico de pago', () => {
  it('escribe la fecha como en el recibo', () => {
    expect(receiptDate('2026-12-23T15:18:46')).toBe('23/Dic/2026');
    expect(receiptDate('')).toBe('');
  });

  it('arma la cadena original del timbre y la omite sin timbrar', () => {
    const timbre = { uuid: 'U', fechaTimbrado: 'F', rfcProvCertif: 'P', selloCFD: 'S', selloSAT: 'X', noCertificadoSAT: '9' };
    expect(timbreOriginalString(timbre)).toBe('||1.1|U|F|P|S|9||');
    expect(timbreOriginalString({ ...timbre, uuid: '' })).toBe('');
  });
});
