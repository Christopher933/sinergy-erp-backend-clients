import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import { LedgerSettings } from '../../../entities/general-ledger/ledger-settings.entity';
import { LedgerEntriesService } from './ledger-entries.service';

/** Días del mes siguiente en que todavía se rehacen los borradores del mes anterior. */
const GRACE_DAYS = 20;

/** Meses que se preparan hoy: el actual y, mientras se declara, el anterior. */
export function periodsToGenerate(today: string): string[] {
  const [year, month, day] = today.split('-').map(Number);
  const previous = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
  return day <= GRACE_DAYS ? [previous, today.slice(0, 7)] : [today.slice(0, 7)];
}

/** Arma los borradores cada noche. Nunca contabiliza: eso lo decide una persona. */
@Injectable()
export class LedgerAutomationService {
  private readonly logger = new Logger(LedgerAutomationService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly entries: LedgerEntriesService,
  ) {}

  @Cron('0 30 3 * * *', { timeZone: 'America/Tijuana' })
  async nightly(): Promise<void> {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tijuana' }).format(new Date());
    await this.run(today);
  }

  async run(today: string): Promise<void> {
    const list = await this.dataSource.getRepository(LedgerSettings).findBy({ auto_generate: true });
    for (const settings of list) {
      for (const period of periodsToGenerate(today)) {
        if (await this.skip(settings.fiscal_configuration_id, period)) continue;
        try {
          await this.entries.generate(settings.tenant_id, null, {
            fiscal_configuration_id: settings.fiscal_configuration_id,
            period,
          });
        } catch (error) {
          this.logger.warn(`Borradores ${settings.fiscal_configuration_id} ${period}: ${(error as Error).message}`);
        }
      }
    }
  }

  /** No toca meses cerrados ni meses de antes de empezar a llevar la contabilidad aquí. */
  private async skip(fiscalId: string, period: string): Promise<boolean> {
    const [row] = await this.dataSource.query(
      `SELECT (SELECT COUNT(*) FROM gl_periods WHERE fiscal_configuration_id = ? AND period = ?) AS closed,
              (SELECT MIN(period) FROM gl_entries WHERE fiscal_configuration_id = ?) AS first_period,
              (SELECT DATE_FORMAT(created_at, '%Y-%m') FROM gl_settings WHERE fiscal_configuration_id = ?) AS started`,
      [fiscalId, period, fiscalId, fiscalId],
    );
    const first = [row.first_period, row.started].filter(Boolean).sort()[0] ?? period;
    return Number(row.closed) > 0 || period < first;
  }
}
