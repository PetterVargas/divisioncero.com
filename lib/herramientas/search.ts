/**
 * Búsqueda del catálogo de herramientas tolerante a lo que escribe la gente:
 * sin tildes ni mayúsculas, palabras en cualquier orden, palabras incompletas
 * ("contraseña fil"), errores de tipeo ("contrasena filtarda"), sinónimos
 * (password → contraseña) y palabras clave de cada herramienta (HIBP, JWT…).
 */
import type { Tool } from './tools';

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const STOPWORDS = new Set([
  'a', 'al', 'como', 'con', 'de', 'del', 'el', 'en', 'es', 'la', 'las', 'lo', 'los', 'mi', 'mis', 'o', 'para',
  'por', 'que', 'se', 'si', 'su', 'tu', 'un', 'una', 'y', 'esta', 'este', 'esto', 'hay', 'herramienta', 'herramientas',
  'the', 'of', 'my', 'is', 'to', 'and', 'for',
]);

/** Grupos de sinónimos (ya normalizados): buscar uno encuentra los demás. */
const SYNONYM_GROUPS: string[][] = [
  ['contrasena', 'contrasenas', 'password', 'passwords', 'clave', 'claves', 'pass'],
  ['correo', 'correos', 'email', 'emails', 'mail', 'mails'],
  ['encabezado', 'encabezados', 'cabecera', 'cabeceras', 'header', 'headers'],
  ['filtrada', 'filtradas', 'filtracion', 'filtraciones', 'brecha', 'brechas', 'fuga', 'leak', 'leaked', 'pwned', 'expuesta', 'comprometida'],
  ['suplantacion', 'spoofing', 'falsificacion', 'impersonacion'],
  ['phishing', 'pishing', 'fishing', 'estafa', 'fraude'],
  ['dominio', 'dominios', 'domain', 'dns'],
  ['ip', 'ips', 'direccion'],
  ['hash', 'hashes', 'huella', 'checksum', 'md5', 'sha'],
  ['codificar', 'codificador', 'decodificar', 'decodificador', 'encode', 'decode', 'encoder', 'decoder'],
  ['generador', 'generar', 'crear', 'generator'],
  ['analizador', 'analizar', 'analisis', 'revisar', 'verificar', 'verificador', 'comprobar', 'validar', 'validador', 'checker', 'check'],
  ['token', 'tokens', 'jwt', 'bearer'],
  ['indicador', 'indicadores', 'ioc', 'iocs', 'ioa'],
  ['metadatos', 'metadata', 'exif'],
  ['cifrado', 'cifrar', 'encriptar', 'encriptacion', 'encrypt', 'encryption', 'criptografia'],
  ['incidente', 'incidentes', 'incident'],
];

const SYNONYMS = new Map<string, Set<string>>();
for (const group of SYNONYM_GROUPS) {
  for (const word of group) {
    const set = SYNONYMS.get(word) ?? new Set<string>();
    group.forEach((w) => set.add(w));
    SYNONYMS.set(word, set);
  }
}

/** Distancia de edición (Levenshtein) con corte temprano. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      rowMin = Math.min(rowMin, curr[j]);
    }
    if (rowMin > max) return max + 1;
    prev = curr;
  }
  return prev[b.length];
}

/** Qué tan bien coincide una palabra de la consulta con una palabra del texto (0 a 1). */
function wordMatch(token: string, word: string): number {
  if (word === token) return 1;
  if (word.startsWith(token)) return token.length >= 2 ? 0.9 : 0.4;
  if (token.length >= 4 && word.includes(token)) return 0.6;
  if (token.length >= 4) {
    const max = token.length >= 7 ? 2 : 1;
    // Compara con la palabra entera y con su inicio, para tolerar errores en palabras incompletas.
    if (editDistance(token, word, max) <= max) return 0.7;
    if (word.length > token.length && editDistance(token, word.slice(0, token.length), max) <= max) return 0.5;
  }
  return 0;
}

interface IndexedTool {
  tool: Tool;
  fields: { words: string[]; weight: number }[];
  title: string;
}

const FIELD_WEIGHTS = { title: 5, keywords: 4, slug: 3, categories: 2, description: 1 };

export function indexTools(tools: Tool[]): IndexedTool[] {
  return tools.map((tool) => ({
    tool,
    title: normalizeText(tool.title),
    fields: [
      { words: normalizeText(tool.title).split(' '), weight: FIELD_WEIGHTS.title },
      { words: normalizeText((tool.keywords ?? []).join(' ')).split(' '), weight: FIELD_WEIGHTS.keywords },
      { words: normalizeText(tool.slug).split(' '), weight: FIELD_WEIGHTS.slug },
      { words: normalizeText(tool.categories.join(' ')).split(' '), weight: FIELD_WEIGHTS.categories },
      { words: normalizeText(tool.description).split(' '), weight: FIELD_WEIGHTS.description },
    ].map((f) => ({ ...f, words: f.words.filter(Boolean) })),
  }));
}

function tokenScore(token: string, entry: IndexedTool): number {
  const variants = SYNONYMS.get(token) ?? new Set([token]);
  let best = 0;
  for (const field of entry.fields) {
    for (const word of field.words) {
      for (const variant of variants) {
        // Un sinónimo vale un poco menos que la palabra escrita.
        const score = wordMatch(variant, word) * field.weight * (variant === token ? 1 : 0.85);
        if (score > best) best = score;
      }
    }
  }
  return best;
}

/** Fracción del puntaje del mejor resultado que debe alcanzar una herramienta para mostrarse. */
const RELATIVE_THRESHOLD = 0.15;

export interface SearchResult {
  tools: Tool[];
  /** true si ninguna herramienta coincide con todas las palabras y se muestran coincidencias parciales. */
  approximate: boolean;
}

export function searchTools(index: IndexedTool[], query: string): SearchResult {
  const normalized = normalizeText(query);
  const allTokens = normalized.split(' ').filter(Boolean);
  const tokens = allTokens.filter((t) => !STOPWORDS.has(t));
  const effective = tokens.length ? tokens : allTokens;
  if (!effective.length) return { tools: index.map((e) => e.tool), approximate: false };

  const scored = index.map((entry, position) => {
    const scores = effective.map((t) => tokenScore(t, entry));
    const matched = scores.filter((s) => s > 0).length;
    let total = scores.reduce((a, b) => a + b, 0);
    if (normalized.length >= 3 && entry.title.includes(normalized)) total += 6;
    return { entry, position, matched, total };
  });

  const byScore = (a: (typeof scored)[number], b: (typeof scored)[number]) => b.total - a.total || a.position - b.position;
  // Descarta coincidencias muy débiles (p. ej. un error de tipeo en la descripción) frente a la mejor.
  const relevant = (list: typeof scored) => {
    const best = list[0]?.total ?? 0;
    return list.filter((s) => s.total >= best * RELATIVE_THRESHOLD);
  };

  const full = relevant(scored.filter((s) => s.matched === effective.length).sort(byScore));
  if (full.length) return { tools: full.map((s) => s.entry.tool), approximate: false };

  const minMatched = Math.max(1, Math.ceil(effective.length / 2));
  const partial = scored.filter((s) => s.matched >= minMatched).sort((a, b) => b.matched - a.matched || byScore(a, b));
  return { tools: partial.slice(0, 12).map((s) => s.entry.tool), approximate: partial.length > 0 };
}
