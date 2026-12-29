import { OrderDocumentService } from './order-document.service';

function setup(enabled: boolean, pending: string[]) {
  const inserted: unknown[][] = [];
  const query = jest.fn(async (sql: string, params: any[]) => {
    if (sql.includes('GET_LOCK')) return [{ free: 1 }];
    if (sql.includes('SELECT so.id')) return pending.map((id) => ({ id }));
    if (sql.includes('next_number AS next')) return [{ next: 79317 }];
    if (sql.includes('MAX(number)')) return [{ last: null }];
    if (sql.includes('INSERT INTO order_documents')) inserted.push(...params[0]);
    return [];
  });
  const dataSource = { query, createQueryRunner: () => ({ query, release: jest.fn() }) };
  const settings = { get: async () => ({ billing_before_departure: enabled }) };
  return { service: new OrderDocumentService(dataSource as any, settings as any), inserted, query };
}

describe('OrderDocumentService.numberRemissions', () => {
  it('da folios RE seguidos y continúa el consecutivo', async () => {
    const { service, inserted, query } = setup(true, ['a', 'b']);
    expect(await service.numberRemissions('t', ['a', 'b', 'c'])).toBe(2);
    expect(inserted.map((row) => [row[2], row[3], row[4]])).toEqual([['a', 'RE', 79317], ['b', 'RE', 79318]]);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('order_document_series'), ['t', 'RE', 79319]);
  });

  it('no numera sin la regla ni cuando no hay pendientes', async () => {
    expect(await setup(false, ['a']).service.numberRemissions('t', ['a'])).toBe(0);
    const none = setup(true, []);
    expect(await none.service.numberRemissions('t', ['a'])).toBe(0);
    expect(none.inserted).toEqual([]);
  });
});
