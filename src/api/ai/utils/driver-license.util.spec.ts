import { normalizeDriverLicense, toNameCase } from './driver-license.util';

describe('driver-license.util', () => {
  it('limpia nombres, número y vigencia', () => {
    const result = normalizeDriverLicense(
      {
        is_license: true,
        first_name: '  JUAN   CARLOS ',
        last_name: 'PÉREZ LÓPEZ',
        license_number: 'B 123 456',
        license_type: 'B',
        is_federal: true,
        issuer: 'SICT',
        expiry_date: '2026-01-31',
        curp: 'PELJ800101HBCRPN09',
        rfc: null,
      },
      new Date('2026-12-15T12:00:00Z'),
    );
    expect(result.first_name).toBe('Juan Carlos');
    expect(result.last_name).toBe('Pérez López');
    expect(result.license_number).toBe('B123456');
    expect(result.is_expired).toBe(true);
    expect(result.rfc).toBeNull();
    expect(result.rfc_prefix).toBe('PELJ800101');
  });

  it('descarta fechas, CURP y RFC mal formados', () => {
    const result = normalizeDriverLicense({
      is_license: false,
      expiry_date: '31/01/2027',
      curp: 'NO-SE-LEE',
      rfc: 'ABC',
    });
    expect(result.is_license).toBe(false);
    expect(result.expiry_date).toBeNull();
    expect(result.is_expired).toBe(false);
    expect(result.curp).toBeNull();
    expect(result.rfc).toBeNull();
    expect(result.rfc_prefix).toBeNull();
  });

  it('pone mayúscula inicial', () => {
    expect(toNameCase('MARÍA DE LOS ÁNGELES')).toBe('María De Los Ángeles');
  });
});
