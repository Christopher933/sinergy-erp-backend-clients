import { NotFoundException } from '@nestjs/common';
import { BillingBranch } from '../../entities/billing/billing-branch.entity';
import { DocumentFormat } from '../../entities/document-formats/document-format.entity';
import { FiscalConfiguration } from '../../entities/billing/fiscal-configuration.entity';
import { DOCUMENT_CATALOG, findFormat, normalizeOptions } from './document-format.catalog';
import { DocumentFormatsService } from './document-formats.service';
import { sampleOrder } from './formats/sample-order';

const ISSUERS = [
  { id: 'fa', tenant_id: 'A', razon_social: 'EMPRESA A', rfc: 'AAA010101AAA' },
  { id: 'fb', tenant_id: 'B', razon_social: 'EMPRESA B', rfc: 'BBB010101BBB' },
] as FiscalConfiguration[];

/** Base en memoria que respeta los filtros: si una consulta olvida la organización, la prueba falla. */
function setup() {
  const rows: any[] = [];
  const matches = (row: any, where: any) => Object.entries(where).every(([key, value]) => row[key] === value);
  const repos = new Map<unknown, any>([
    [FiscalConfiguration, { find: async ({ where }: any) => ISSUERS.filter((row) => matches(row, where)), findOne: async ({ where }: any) => ISSUERS.find((row) => matches(row, where)) ?? null }],
    [BillingBranch, { findOne: async () => null }],
    [
      DocumentFormat,
      {
        findOne: async ({ where }: any) => rows.find((row) => matches(row, where)) ?? null,
        upsert: async (row: any, keys: string[]) => {
          const index = rows.findIndex((item) => keys.every((key) => item[key] === row[key]));
          if (index < 0) rows.push(row);
          else rows[index] = row;
        },
      },
    ],
  ]);
  const dataSource = {
    getRepository: (entity: unknown) => repos.get(entity),
    query: async (sql: string, [tenantId]: string[]) => (sql.includes('document_formats') ? rows.filter((row) => row.tenant_id === tenantId) : []),
  };
  return { service: new DocumentFormatsService(dataSource as any, {} as any), rows };
}

const format = { format: 'promissory', options: { color: '#006400', interest_rate: 8, copies: 2 } };

describe('DocumentFormatsService', () => {
  it('sin configurar, toda razón social usa el estándar', async () => {
    const { service } = setup();
    expect((await service.resolve('A', 'fa', 'remission')).format).toBe('standard');
    expect(await service.remission('A', { ...sampleOrder(ISSUERS[0], null), fiscal_configuration_id: 'fa' } as any, 'RE-1')).toBeNull();
  });

  it('el formato de una organización no cambia el de otra', async () => {
    const { service } = setup();
    await service.save('A', 'u', 'fa', 'remission', format);
    expect(await service.resolve('A', 'fa', 'remission')).toMatchObject({ format: 'promissory', options: { color: '#006400' } });
    expect((await service.resolve('B', 'fb', 'remission')).format).toBe('standard');
    expect((await service.resolve('B', 'fa', 'remission')).format).toBe('standard');
    expect((await service.list('B')).issuers.map((issuer) => [issuer.id, issuer.formats.remission.format])).toEqual([['fb', 'standard']]);
  });

  it('nadie guarda ni previsualiza con la razón social de otra organización', async () => {
    const { service, rows } = setup();
    await expect(service.save('B', 'u', 'fa', 'remission', format)).rejects.toThrow(NotFoundException);
    await expect(service.preview('B', 'fa', 'remission', format)).rejects.toThrow(NotFoundException);
    expect(rows).toEqual([]);
  });

  it('un formato que ya no existe imprime el estándar', async () => {
    const { service, rows } = setup();
    rows.push({ tenant_id: 'A', fiscal_configuration_id: 'fa', document: 'remission', format: 'retirado', options: {} });
    expect((await service.resolve('A', 'fa', 'remission')).format).toBe('standard');
  });

  it('dibuja el PDF con pagaré', async () => {
    const { service } = setup();
    const { buffer } = await service.preview('A', 'fa', 'remission', format);
    expect(buffer!.subarray(0, 4).toString()).toBe('%PDF');
  });
});

describe('catálogo de formatos', () => {
  it('descarta opciones desconocidas y corrige las inválidas', () => {
    const options = normalizeOptions(findFormat('remission', 'promissory')!, { color: 'verde', copies: 9, interest_rate: 500, extra: 1 });
    expect(options).toMatchObject({ color: '#1e3a5f', copies: 2, interest_rate: 100 });
    expect(options).not.toHaveProperty('extra');
  });

  it('todo documento tiene formato estándar', () => {
    expect(DOCUMENT_CATALOG.every((document) => document.formats[0].key === 'standard')).toBe(true);
  });
});
