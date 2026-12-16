import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { BackgroundProcessLog } from '../../entities/background-processes/background-process-log.entity';

export type BackgroundProcessEvent = 'run' | 'waiting' | 'hold' | 'reserved' | 'released' | 'error';
export type BackgroundProcessTrigger = 'receipt' | 'cron' | 'manual' | 'cancel' | 'create';

export interface BackgroundProcessLogInput {
  tenantId: string;
  processCode: string;
  event: BackgroundProcessEvent;
  message: string;
  trigger?: BackgroundProcessTrigger | null;
  sourceLabel?: string | null;
  salesOrderId?: string | null;
  salesOrderFolio?: string | null;
  productId?: string | null;
  productName?: string | null;
  quantity?: number | null;
  uom?: string | null;
  userId?: string | null;
}

export interface BackgroundProcessLogQuery {
  process?: string;
  event?: string;
  search?: string;
  page?: number;
  limit?: number;
}

/** Guarda y consulta la bitácora de procesos en segundo plano. Nunca rompe el proceso que la llama. */
@Injectable()
export class BackgroundProcessLogService {
  private readonly logger = new Logger(BackgroundProcessLogService.name);

  constructor(
    @InjectRepository(BackgroundProcessLog)
    private readonly repo: Repository<BackgroundProcessLog>,
  ) {}

  async log(input: BackgroundProcessLogInput): Promise<void> {
    try {
      await this.repo.insert({
        id: uuidv4(),
        tenant_id: input.tenantId,
        process_code: input.processCode,
        event: input.event,
        trigger_source: input.trigger ?? null,
        source_label: input.sourceLabel?.slice(0, 120) ?? null,
        sales_order_id: input.salesOrderId ?? null,
        sales_order_folio: input.salesOrderFolio ?? null,
        product_id: input.productId ?? null,
        product_name: input.productName?.slice(0, 255) ?? null,
        quantity: input.quantity === null || input.quantity === undefined ? null : input.quantity.toFixed(3),
        uom: input.uom?.slice(0, 40) ?? null,
        message: input.message.slice(0, 500),
        user_id: input.userId ?? null,
      });
    } catch (error) {
      this.logger.warn(`No se pudo guardar la bitácora (${input.processCode}): ${(error as Error).message}`);
    }
  }

  async list(tenantId: string, query: BackgroundProcessLogQuery) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 50));
    const qb = this.repo
      .createQueryBuilder('log')
      .where('log.tenant_id = :tenantId', { tenantId })
      .orderBy('log.created_at', 'DESC')
      .addOrderBy('log.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);
    if (query.process) qb.andWhere('log.process_code = :process', { process: query.process });
    if (query.event) qb.andWhere('log.event = :event', { event: query.event });
    const search = String(query.search ?? '').trim();
    if (search) {
      qb.andWhere(
        new Brackets((sub) => {
          sub
            .where('log.sales_order_folio LIKE :term', { term: `%${search}%` })
            .orWhere('log.product_name LIKE :term', { term: `%${search}%` })
            .orWhere('log.source_label LIKE :term', { term: `%${search}%` })
            .orWhere('log.message LIKE :term', { term: `%${search}%` });
        }),
      );
    }
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  /** Última actividad del proceso (para la tarjeta). */
  async lastActivity(tenantId: string, processCode: string): Promise<Date | null> {
    const row = await this.repo.findOne({
      where: { tenant_id: tenantId, process_code: processCode },
      order: { created_at: 'DESC' },
      select: ['created_at'],
    });
    return row?.created_at ?? null;
  }

  async countSince(tenantId: string, processCode: string, since: Date): Promise<Record<string, number>> {
    const rows: { event: string; total: string }[] = await this.repo
      .createQueryBuilder('log')
      .select('log.event', 'event')
      .addSelect('COUNT(*)', 'total')
      .where('log.tenant_id = :tenantId AND log.process_code = :processCode AND log.created_at >= :since', {
        tenantId,
        processCode,
        since,
      })
      .groupBy('log.event')
      .getRawMany();
    return Object.fromEntries(rows.map((row) => [row.event, Number(row.total)]));
  }
}
