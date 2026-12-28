/** Columnas del cliente que se buscan en el filtro «Cliente» de Órdenes de venta. */
const SEARCH_COLUMNS = [
  'name',
  'lastname',
  'company_name',
  'fiscal_razon_social',
  'fiscal_rfc',
  'email',
  'additional_name',
  'additional_lastname',
];
const PHONE_COLUMNS = ['phone', 'additional_phone'];

const escapeLike = (text: string): string => text.replace(/[\\%_]/g, (char) => `\\${char}`);

/** «664-123 4567» y «6641234567» son el mismo teléfono. */
const digitsSql = (column: string): string =>
  `REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(${column}, ' ', ''), '-', ''), '(', ''), ')', ''), '+', '')`;

/** Todas las palabras deben aparecer en algún dato del cliente, sin importar el orden. */
export function customerSearchCondition(search: string, alias: string): { sql: string; params: string[] } | null {
  const text = search.trim().slice(0, 100);
  if (text.length < 2) return null;

  if (/^[\d\s()+-]+$/.test(text)) {
    const digits = text.replace(/\D/g, '');
    if (!digits) return null;
    const columns = PHONE_COLUMNS.map((column) => `${digitsSql(`${alias}.${column}`)} LIKE ?`);
    // Hay clientes cuyo nombre lleva números.
    return {
      sql: `(${[...columns, `${alias}.name LIKE ?`].join(' OR ')})`,
      params: [...columns.map(() => `%${digits}%`), `%${escapeLike(text)}%`],
    };
  }

  const words = text.split(/\s+/).slice(0, 6);
  const params: string[] = [];
  const sql = words.map((word) => {
    const like = `%${escapeLike(word)}%`;
    return `(${[...SEARCH_COLUMNS, ...PHONE_COLUMNS]
      .map((column) => {
        params.push(like);
        return `${alias}.${column} LIKE ?`;
      })
      .join(' OR ')})`;
  });
  return { sql: `(${sql.join(' AND ')})`, params };
}

/** Las palabras deben estar en la razón social o en el RFC. */
export function razonSearchCondition(search: string, alias: string): { sql: string; params: string[] } | null {
  const text = search.trim().slice(0, 100);
  if (text.length < 2) return null;
  const params: string[] = [];
  const sql = text
    .split(/\s+/)
    .slice(0, 6)
    .map((word) => {
      const like = `%${escapeLike(word)}%`;
      params.push(like, like);
      return `(${alias}.fiscal_razon_social LIKE ? OR ${alias}.fiscal_rfc LIKE ?)`;
    });
  return { sql: `(${sql.join(' AND ')})`, params };
}
