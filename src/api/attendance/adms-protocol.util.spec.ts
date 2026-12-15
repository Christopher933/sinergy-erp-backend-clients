import { bodyToText, buildOptionsResponse, normalizePin, parseAttLog, parseInfo } from './adms-protocol.util';

describe('adms-protocol.util', () => {
  it('lee checadas ATTLOG separadas por tabulador', () => {
    const body = '101\t2026-12-15 08:01:22\t0\t1\t0\t0\t0\r\n0102\t2026-12-15 18:00:05\t1\t15\t\t\r\n\r\nbasura\r\n';
    const rows = parseAttLog(body);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ pin: '101', punchedAt: '2026-12-15 08:01:22', punchDate: '2026-12-15', state: 0, verify: 1 });
    expect(rows[1]).toMatchObject({ pin: '0102', state: 1, verify: 15 });
  });

  it('normaliza PIN sin ceros a la izquierda', () => {
    expect(normalizePin('0102')).toBe('102');
    expect(normalizePin(' 102 ')).toBe('102');
    expect(normalizePin('0')).toBe('0');
    expect(normalizePin('a7')).toBe('A7');
  });

  it('convierte el cuerpo de Buffer o formulario a texto', () => {
    expect(bodyToText(Buffer.from('x'))).toBe('x');
    expect(bodyToText({ '101\t2026-12-15 08:01:22': '' })).toBe('101\t2026-12-15 08:01:22');
    expect(bodyToText(undefined)).toBe('');
  });

  it('arma opciones con zona horaria y pide todas las checadas', () => {
    const r = buildOptionsResponse('ABC123', -6);
    expect(r).toContain('GET OPTION FROM: ABC123');
    expect(r).toContain('ATTLOGStamp=None');
    expect(r).toContain('TimeZone=-6');
  });

  it('lee el INFO del reloj', () => {
    expect(parseInfo('Ver 8.0.4.2,12,24,350,192.168.1.201')).toMatchObject({ firmware: 'Ver 8.0.4.2', users: '12', ip: '192.168.1.201' });
  });
});
