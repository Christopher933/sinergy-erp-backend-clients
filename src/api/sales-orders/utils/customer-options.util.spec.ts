import { customerSearchCondition, razonSearchCondition } from './customer-options.util';

describe('Buscador de clientes del filtro', () => {
  it('pide al menos dos letras', () => {
    expect(customerSearchCondition(' a ', 'c')).toBeNull();
    expect(razonSearchCondition('', 'c')).toBeNull();
  });

  it('cada palabra se busca por separado', () => {
    const { sql, params } = customerSearchCondition('juan recetas', 'c')!;
    expect(sql.match(/ AND /g)).toHaveLength(1);
    expect(params.filter((value) => value === '%juan%')).toHaveLength(10);
    expect(sql.match(/\?/g)).toHaveLength(params.length);
  });

  it('el teléfono se busca sin espacios ni guiones', () => {
    const { sql, params } = customerSearchCondition('664 123-45', 'c')!;
    expect(params.slice(0, 2)).toEqual(['%66412345%', '%66412345%']);
    expect(sql.match(/LIKE \?/g)).toHaveLength(params.length);
  });

  it('% y _ no son comodines', () => {
    expect(razonSearchCondition('10%_', 'c')!.params[0]).toBe('%10\\%\\_%');
  });
});
