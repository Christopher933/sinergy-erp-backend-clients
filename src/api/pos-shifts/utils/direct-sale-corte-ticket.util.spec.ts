import { buildDirectCorteTicketLines, formatCorteDate, formatCorteTime } from './direct-sale-corte-ticket.util';

describe('ticket de corte de venta directa', () => {
  it('lista ventas, productos y total con hora de 12 h', () => {
    const lines = buildDirectCorteTicketLines({
      number: 2,
      shiftDate: '2026-12-15',
      openedAt: '2026-12-15T22:00:00Z',
      closedAt: '2026-12-16T00:06:00Z',
      sales: [
        { folio: 'OSV-000001', created_at: '2026-12-15T23:00:00Z', total: 65 },
        { folio: 'OSV-000002', created_at: '2026-12-15T23:30:00Z', total: 30 },
      ],
      products: [{ name: 'Americano en las rocas', quantity: 1, total: 65 }],
    }).join('\n');
    expect(lines).toContain('CORTE 2 - 15 dic 2026');
    expect(lines).toContain('2:00 pm a 4:06 pm');
    expect(lines).toMatch(/OSV-000001 3:00 pm\s+\$65\.00/);
    expect(lines).toMatch(/1 Americano en las rocas\s+\$65\.00/);
    expect(lines).toMatch(/Total efectivo:\s+\$95\.00/);
  });

  it('formatos', () => {
    expect(formatCorteDate('2026-01-05')).toBe('5 ene 2026');
    expect(formatCorteTime('2026-12-16T00:06:00Z')).toBe('4:06 pm');
    expect(formatCorteTime('2026-12-16 00:06:00')).toBe('4:06 pm');
  });
});
