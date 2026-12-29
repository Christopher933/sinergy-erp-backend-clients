import { completeSchedule, nextScheduleDate } from './customer-schedule.util';

describe('nextScheduleDate', () => {
  it('semanal y quincenal conservan el día de la semana y saltan lo atrasado', () => {
    expect(nextScheduleDate('2026-12-21', 'weekly', 21, '2026-12-21')).toBe('2026-12-28');
    expect(nextScheduleDate('2026-12-07', 'weekly', 7, '2026-12-28')).toBe('2027-01-04');
    expect(nextScheduleDate('2026-12-21', 'biweekly', 21, '2026-12-28')).toBe('2027-01-04');
  });
  it('mensual: el 31 cae en el último día de un mes corto y luego vuelve', () => {
    expect(nextScheduleDate('2027-01-31', 'monthly', 31, '2027-01-31')).toBe('2027-02-28');
    expect(nextScheduleDate('2027-02-28', 'monthly', 31, '2027-02-28')).toBe('2027-03-31');
    expect(nextScheduleDate('2026-12-15', 'monthly', 15, '2027-02-20')).toBe('2027-03-15');
  });
  it('de una sola vez no se repite', () => {
    expect(nextScheduleDate('2026-12-28', 'once', 28, '2026-12-28')).toBeNull();
  });
});

describe('completeSchedule', () => {
  const db = (day: string | null) => ({ query: jest.fn(async (sql: string) => (sql.startsWith('SELECT') ? [{ id: 's', frequency: 'weekly', month_day: 5, day }] : [])) });
  const input = { tenantId: 't', partyKey: 'rfc:A', kind: 'invoicing' as const, userId: 'u', today: '2026-12-28' };
  it('hacerlo antes de tiempo no mueve la fecha', async () => {
    const early = db('2027-01-05');
    await expect(completeSchedule(early, input)).resolves.toBe(false);
    expect(early.query).toHaveBeenCalledTimes(1);
    await expect(completeSchedule(db('2027-01-05'), { ...input, early: true })).resolves.toBe(true);
  });
  it('lo que tocaba pasa a la siguiente', async () => {
    const due = db('2026-12-28');
    await expect(completeSchedule(due, input)).resolves.toBe(true);
    expect((due.query.mock.calls as unknown[][])[1][1]).toEqual(['2027-01-04', 'u', 's']);
  });
});
