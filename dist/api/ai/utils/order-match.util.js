"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeText = normalizeText;
exports.refKey = refKey;
exports.searchTokens = searchTokens;
exports.matchScore = matchScore;
exports.obviousMatch = obviousMatch;
const STOP_WORDS = new Set([
    'de', 'del', 'la', 'el', 'los', 'las', 'y', 'con', 'sin', 'para', 'por', 'en', 'a', 'al',
    'kg', 'kgs', 'kilo', 'kilos', 'gr', 'grs', 'gramos', 'lt', 'lts', 'litro', 'litros', 'ml',
    'pz', 'pza', 'pzas', 'pieza', 'piezas', 'caja', 'cajas', 'cja', 'bulto', 'bultos', 'paq',
    'paquete', 'paquetes', 'manojo', 'manojos', 'docena', 'docenas', 'tarima', 'costal', 'costales',
    'pq', 'cj', 'und', 'unidad', 'unidades', 'x',
]);
function normalizeText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9ñ]+/g, ' ')
        .trim()
        .replace(/\s+/g, ' ');
}
function refKey(value) {
    return normalizeText(value).slice(0, 191);
}
function searchTokens(value) {
    const words = normalizeText(value)
        .split(' ')
        .filter((word) => word.length >= 2 && !STOP_WORDS.has(word) && !/^\d+([.,]\d+)?$/.test(word));
    return Array.from(new Set(words));
}
function stem(word) {
    if (word.length > 4 && word.endsWith('es'))
        return word.slice(0, -2);
    if (word.length > 3 && word.endsWith('s'))
        return word.slice(0, -1);
    return word;
}
function matchScore(ref, product) {
    const refNorm = normalizeText(ref);
    const skus = [product.sku, product.external_sku].map((sku) => normalizeText(sku)).filter(Boolean);
    if (refNorm && skus.includes(refNorm))
        return 1;
    const refWords = searchTokens(ref).map(stem);
    if (!refWords.length)
        return 0;
    const nameWords = searchTokens(product.name).map(stem);
    if (!nameWords.length)
        return 0;
    let hits = 0;
    for (const word of refWords) {
        if (nameWords.some((name) => name === word || (word.length >= 4 && (name.startsWith(word) || word.startsWith(name))))) {
            hits += 1;
        }
    }
    if (!hits)
        return 0;
    const coverage = hits / refWords.length;
    const precision = hits / nameWords.length;
    return Math.round((coverage * 0.75 + precision * 0.25) * 100) / 100;
}
function obviousMatch(scores) {
    const [first = 0, second = 0] = scores;
    if (first < 0.34)
        return 'not_found';
    if (first >= 0.99 && second < 0.99)
        return 'found';
    if (first >= 0.75 && first - second >= 0.3)
        return 'found';
    return null;
}
//# sourceMappingURL=order-match.util.js.map