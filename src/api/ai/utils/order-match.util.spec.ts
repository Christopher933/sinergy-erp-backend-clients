import { matchScore, normalizeText, obviousMatch, searchTokens } from './order-match.util';

describe('order-match.util', () => {
  it('normaliza acentos y unidades', () => {
    expect(normalizeText('  Limón  Persa ')).toBe('limon persa');
    expect(searchTokens('10 kg Cebolla Blanca')).toEqual(['cebolla', 'blanca']);
  });

  it('puntúa mejor el producto con todas las palabras', () => {
    const blanca = matchScore('cebolla blanca', { name: 'CEBOLLA BLANCA' });
    const morada = matchScore('cebolla blanca', { name: 'CEBOLLA MORADA' });
    expect(blanca).toBeGreaterThan(morada);
    expect(matchScore('cebollas', { name: 'Cebolla blanca' })).toBeGreaterThan(0.5);
  });

  it('el SKU exacto gana', () => {
    expect(matchScore('08027KILO', { name: 'Azúcar estándar', sku: '08027KILO' })).toBe(1);
  });

  it('decide solo lo obvio', () => {
    expect(obviousMatch([1, 0.5])).toBe('found');
    expect(obviousMatch([0.8, 0.8])).toBeNull();
    expect(obviousMatch([0.2])).toBe('not_found');
  });
});
