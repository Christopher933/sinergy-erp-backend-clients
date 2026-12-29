import { nextRange, queryWindow, satToday, splitRange } from './sat-periods.util';

describe('periodos de descarga del SAT', () => {
  it('avanza mes por mes hasta ayer', () => {
    expect(nextRange('2026-10-05', null, '2026-12-29')).toEqual({ from: '2026-10-05', to: '2026-10-31' });
    expect(nextRange('2026-10-05', '2026-11-30', '2026-12-29')).toEqual({ from: '2026-11-28', to: '2026-12-28' });
    expect(nextRange('2026-10-05', '2026-12-28', '2026-12-29')).toBeNull();
  });

  it('el traslape no pasa del primer día elegido', () => {
    expect(nextRange('2026-12-01', '2026-12-01', '2026-12-03')).toEqual({ from: '2026-12-01', to: '2026-12-02' });
  });

  it('parte un periodo sin huecos y no parte un solo día', () => {
    expect(splitRange('2026-12-01', '2026-12-31')).toEqual([
      { from: '2026-12-01', to: '2026-12-16' },
      { from: '2026-12-17', to: '2026-12-31' },
    ]);
    expect(splitRange('2026-12-01', '2026-12-01')).toEqual([]);
  });

  it('cada intento empieza un segundo antes', () => {
    expect(queryWindow('2026-12-01', '2026-12-31', 0).from).toBe('2026-12-01T00:00:00');
    expect(queryWindow('2026-12-01', '2026-12-31', 2)).toEqual({ from: '2026-11-30T23:59:58', to: '2026-12-31T23:59:59' });
  });

  it('usa la hora del centro', () => {
    expect(satToday(new Date('2026-12-29T05:30:00Z'))).toBe('2026-12-28');
  });
});
