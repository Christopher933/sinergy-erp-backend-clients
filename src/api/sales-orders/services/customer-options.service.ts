import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { customerSearchCondition, razonSearchCondition } from '../utils/customer-options.util';

export interface CustomerOptions {
  /** Razones sociales con más de un cliente. */
  groups: Array<{ razon: string; rfc: string | null; customers: number }>;
  customers: Array<{ id: number; name: string; razon: string | null; rfc: string | null; phone: string | null }>;
}

const clean = (value: unknown): string | null => String(value ?? '').trim() || null;

/** Opciones del filtro «Cliente» de Órdenes de venta. */
@Injectable()
export class CustomerOptionsService {
  constructor(private readonly dataSource: DataSource) {}

  async search(tenantId: string, search: string): Promise<CustomerOptions> {
    const byCustomer = customerSearchCondition(search, 'c');
    const byRazon = razonSearchCondition(search, 'c');
    if (!byCustomer || !byRazon) return { groups: [], customers: [] };

    const [groups, customers] = await Promise.all([
      this.dataSource.query(
        `SELECT MIN(TRIM(c.fiscal_razon_social)) AS razon, MIN(c.fiscal_rfc) AS rfc, COUNT(*) AS customers
           FROM customers c
          WHERE c.tenant_id = ?
            AND TRIM(c.fiscal_razon_social) IN (
              SELECT razon FROM (
                SELECT DISTINCT TRIM(c.fiscal_razon_social) AS razon FROM customers c
                 WHERE c.tenant_id = ? AND TRIM(COALESCE(c.fiscal_razon_social, '')) <> '' AND ${byRazon.sql}
              ) found
            )
          GROUP BY TRIM(c.fiscal_razon_social)
         HAVING COUNT(*) > 1
          ORDER BY customers DESC, razon
          LIMIT 8`,
        [tenantId, tenantId, ...byRazon.params],
      ),
      this.dataSource.query(
        `SELECT c.id, c.name, c.lastname, c.company_name, c.fiscal_razon_social AS razon, c.fiscal_rfc AS rfc, c.phone
           FROM customers c
          WHERE c.tenant_id = ? AND ${byCustomer.sql}
          ORDER BY c.name, c.lastname, c.id
          LIMIT 30`,
        [tenantId, ...byCustomer.params],
      ),
    ]);

    return {
      groups: groups.map((row: any) => ({ razon: row.razon, rfc: clean(row.rfc), customers: Number(row.customers) })),
      customers: customers.map((row: any) => ({
        id: Number(row.id),
        name: clean([row.name, row.lastname].filter(Boolean).join(' ')) ?? clean(row.company_name) ?? 'Sin nombre',
        razon: clean(row.razon),
        rfc: clean(row.rfc),
        phone: clean(row.phone),
      })),
    };
  }
}
