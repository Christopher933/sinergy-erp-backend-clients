import type { EntityManager } from 'typeorm';
import type { ScheduleFrequency, ScheduleKind } from '../../../entities/accounting/customer-schedule.entity';

const DAY = 86_400_000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

/** La primera fecha después de `today`. `null` si era de una sola vez. */
export function nextScheduleDate(from: string, frequency: ScheduleFrequency, monthDay: number, today: string): string | null {
  if (frequency === 'once') return null;
  if (frequency === 'monthly') {
    const [year, month] = from.split('-').map(Number);
    for (let step = 1; ; step += 1) {
      const lastDay = new Date(Date.UTC(year, month + step, 0)).getUTCDate();
      const date = iso(Date.UTC(year, month - 1 + step, Math.min(monthDay, lastDay)));
      if (date > today) return date;
    }
  }
  const every = (frequency === 'weekly' ? 7 : 14) * DAY;
  let time = Date.parse(`${from}T00:00:00Z`) + every;
  while (iso(time) <= today) time += every;
  return iso(time);
}

/** Marca lo programado como hecho y pasa a la siguiente fecha. Hacerlo antes de tiempo no la mueve, salvo que se pida. */
export async function completeSchedule(
  manager: Pick<EntityManager, 'query'>,
  input: { tenantId: string; partyKey: string; kind: ScheduleKind; userId: string; today: string; early?: boolean },
): Promise<boolean> {
  const [row]: Array<{ id: string; frequency: ScheduleFrequency; month_day: number; day: string | null }> = await manager.query(
    `SELECT id, frequency, month_day, DATE_FORMAT(next_date, '%Y-%m-%d') AS day FROM acc_customer_schedules
      WHERE tenant_id = ? AND party_key = ? AND kind = ?`,
    [input.tenantId, input.partyKey, input.kind],
  );
  if (!row?.day || (row.day > input.today && !input.early)) return false;
  await manager.query(`UPDATE acc_customer_schedules SET next_date = ?, last_done_at = NOW(), last_done_by = ? WHERE id = ?`, [
    nextScheduleDate(row.day, row.frequency, Number(row.month_day), input.today),
    input.userId,
    row.id,
  ]);
  return true;
}
