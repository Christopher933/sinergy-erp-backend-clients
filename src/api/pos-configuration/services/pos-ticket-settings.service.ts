import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PosTicketSettings } from '../../../entities/pos/pos-ticket-settings.entity';
import {
  FULL_TICKET_OPTIONS,
  SHORT_TICKET_OPTIONS,
  resolveTicketOptions,
  sanitizeTicketOptions,
} from '../../sales-orders/utils/pos-ticket-options.util';

export interface TicketScopeInput {
  fiscal_configuration_id?: string | null;
  billing_branch_id?: string | null;
}

/** Configuración del ticket del POS por organización, razón social o sucursal (en cascada). */
@Injectable()
export class PosTicketSettingsService {
  constructor(
    @InjectRepository(PosTicketSettings) private readonly repo: Repository<PosTicketSettings>,
    private readonly dataSource: DataSource,
  ) {}

  /** Todo lo que necesita la pantalla: niveles, lo guardado en cada uno y lo efectivo. */
  async overview(tenantId: string) {
    const [rows, fiscals, branches] = await Promise.all([
      this.repo.find({ where: { tenant_id: tenantId } }),
      this.dataSource.query(
        `SELECT id, razon_social FROM fiscal_configurations WHERE tenant_id = ? ORDER BY razon_social`,
        [tenantId],
      ) as Promise<{ id: string; razon_social: string }[]>,
      this.dataSource.query(
        `SELECT b.id, b.code, b.city, b.fiscal_configuration_id
           FROM billing_branches b
           JOIN fiscal_configurations fc ON fc.id = b.fiscal_configuration_id
          WHERE fc.tenant_id = ? AND b.status = 1
          ORDER BY b.code`,
        [tenantId],
      ) as Promise<{ id: string; code: string; city: string | null; fiscal_configuration_id: string }[]>,
    ]);
    const saved = rows.map((r) => ({
      scope_key: r.scope_key,
      fiscal_configuration_id: r.fiscal_configuration_id,
      billing_branch_id: r.billing_branch_id,
      options: sanitizeTicketOptions(r.options),
      updated_at: r.updated_at,
    }));
    return {
      defaults: FULL_TICKET_OPTIONS,
      presets: { full: FULL_TICKET_OPTIONS, short: SHORT_TICKET_OPTIONS },
      fiscal_configurations: fiscals,
      branches: branches.map((b) => ({
        id: b.id,
        name: b.code,
        city: b.city?.trim() || null,
        fiscal_configuration_id: b.fiscal_configuration_id,
      })),
      saved,
      effective: {
        org: resolveTicketOptions(rows, null, null),
        fiscal: Object.fromEntries(fiscals.map((f) => [f.id, resolveTicketOptions(rows, f.id, null)])),
        branch: Object.fromEntries(
          branches.map((b) => [b.id, resolveTicketOptions(rows, b.fiscal_configuration_id, b.id)]),
        ),
      },
    };
  }

  /** Guarda lo que cambia en un nivel (reemplaza lo que ese nivel tenía). */
  async save(tenantId: string, userId: string, scope: TicketScopeInput, options: unknown) {
    const target = await this.resolveScope(tenantId, scope);
    const clean = sanitizeTicketOptions(options);
    const existing = await this.repo.findOne({ where: { tenant_id: tenantId, scope_key: target.scope_key } });
    const row =
      existing ??
      this.repo.create({
        tenant_id: tenantId,
        scope_key: target.scope_key,
        fiscal_configuration_id: target.fiscal_configuration_id,
        billing_branch_id: target.billing_branch_id,
      });
    row.options = clean as Record<string, unknown>;
    row.updated_by = userId;
    await this.repo.save(row);
    return this.overview(tenantId);
  }

  /** Quita la configuración de un nivel: vuelve a heredar del nivel de arriba. */
  async reset(tenantId: string, scope: TicketScopeInput) {
    const target = await this.resolveScope(tenantId, scope);
    await this.repo.delete({ tenant_id: tenantId, scope_key: target.scope_key });
    return this.overview(tenantId);
  }

  private async resolveScope(tenantId: string, scope: TicketScopeInput) {
    const branchId = scope.billing_branch_id || null;
    const fiscalId = scope.fiscal_configuration_id || null;
    if (branchId) {
      const rows: { fiscal_configuration_id: string }[] = await this.dataSource.query(
        `SELECT b.fiscal_configuration_id FROM billing_branches b
           JOIN fiscal_configurations fc ON fc.id = b.fiscal_configuration_id
          WHERE b.id = ? AND fc.tenant_id = ? LIMIT 1`,
        [branchId, tenantId],
      );
      if (!rows.length) throw new NotFoundException('Sucursal no encontrada');
      return {
        scope_key: `br:${branchId}`,
        fiscal_configuration_id: rows[0].fiscal_configuration_id,
        billing_branch_id: branchId,
      };
    }
    if (fiscalId) {
      const rows = await this.dataSource.query(
        `SELECT 1 FROM fiscal_configurations WHERE id = ? AND tenant_id = ? LIMIT 1`,
        [fiscalId, tenantId],
      );
      if (!rows.length) throw new NotFoundException('Razón social no encontrada');
      return { scope_key: `fc:${fiscalId}`, fiscal_configuration_id: fiscalId, billing_branch_id: null };
    }
    // Sin razón social ni sucursal: nivel organización.
    if (!tenantId) throw new BadRequestException('Organización no válida');
    return { scope_key: 'org', fiscal_configuration_id: null, billing_branch_id: null };
  }
}
