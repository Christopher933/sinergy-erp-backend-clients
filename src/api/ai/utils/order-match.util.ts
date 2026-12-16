/**
 * Utilidades de "Crear orden con IA": normalizar lo que escribe el cliente y puntuar
 * productos del catálogo contra ese texto (sin IA; la IA solo desempata).
 */

/** Palabras que no ayudan a encontrar el producto (unidades, conectores). */
const STOP_WORDS = new Set([
  'de', 'del', 'la', 'el', 'los', 'las', 'y', 'con', 'sin', 'para', 'por', 'en', 'a', 'al',
  'kg', 'kgs', 'kilo', 'kilos', 'gr', 'grs', 'gramos', 'lt', 'lts', 'litro', 'litros', 'ml',
  'pz', 'pza', 'pzas', 'pieza', 'piezas', 'caja', 'cajas', 'cja', 'bulto', 'bultos', 'paq',
  'paquete', 'paquetes', 'manojo', 'manojos', 'docena', 'docenas', 'tarima', 'costal', 'costales',
  'pq', 'cj', 'und', 'unidad', 'unidades', 'x',
]);

/** Minúsculas, sin acentos ni signos; espacios simples. */
export function normalizeText(value: string | null | undefined): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Llave estable de una referencia del cliente (para recordar su producto). */
export function refKey(value: string): string {
  return normalizeText(value).slice(0, 191);
}

/** Palabras útiles para buscar (sin unidades, números sueltos ni conectores). */
export function searchTokens(value: string): string[] {
  const words = normalizeText(value)
    .split(' ')
    .filter((word) => word.length >= 2 && !STOP_WORDS.has(word) && !/^\d+([.,]\d+)?$/.test(word));
  return Array.from(new Set(words));
}

/** Singular simple: "cebollas" → "cebolla", "limones" → "limon". */
function stem(word: string): string {
  if (word.length > 4 && word.endsWith('es')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s')) return word.slice(0, -1);
  return word;
}

/**
 * Qué tanto se parece un producto a la referencia (0 a 1).
 * Pesa más que estén todas las palabras de la referencia; resta poco por palabras extra del producto.
 */
export function matchScore(ref: string, product: { name: string; sku?: string | null; external_sku?: string | null }): number {
  const refNorm = normalizeText(ref);
  const skus = [product.sku, product.external_sku].map((sku) => normalizeText(sku)).filter(Boolean);
  if (refNorm && skus.includes(refNorm)) return 1;

  const refWords = searchTokens(ref).map(stem);
  if (!refWords.length) return 0;
  const nameWords = searchTokens(product.name).map(stem);
  if (!nameWords.length) return 0;

  let hits = 0;
  for (const word of refWords) {
    if (nameWords.some((name) => name === word || (word.length >= 4 && (name.startsWith(word) || word.startsWith(name))))) {
      hits += 1;
    }
  }
  if (!hits) return 0;
  const coverage = hits / refWords.length;
  const precision = hits / nameWords.length;
  return Math.round((coverage * 0.75 + precision * 0.25) * 100) / 100;
}

export type LineStatus = 'found' | 'ambiguous' | 'not_found';

/**
 * Decide sin IA cuando es obvio: uno solo con buen puntaje y lejos del segundo.
 * Devuelve null si hay que preguntarle a la IA (o al usuario).
 */
export function obviousMatch(scores: number[]): 'found' | 'not_found' | null {
  const [first = 0, second = 0] = scores;
  if (first < 0.34) return 'not_found';
  if (first >= 0.99 && second < 0.99) return 'found';
  if (first >= 0.75 && first - second >= 0.3) return 'found';
  return null;
}
