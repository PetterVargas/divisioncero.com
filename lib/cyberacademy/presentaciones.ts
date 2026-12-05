import fs from 'node:fs';
import path from 'node:path';
import { domains, presentacionesRoute } from '@/lib/cyberacademy/shared';

export type Deck = {
  slug: string;
  title: string;
  description: string;
  url: string;
  // Decks de referencia (p. ej. la demo de Slidev): se publican pero no se indexan.
  noindex: boolean;
};

export type DeckGroup = {
  slug: string;
  name: string;
  title: string;
  decks: Deck[];
};

// Mismo registro que usa el build de Slidev (cyberacademy/presentaciones/decks.json).
const decksPath = path.join(process.cwd(), 'cyberacademy', 'presentaciones', 'decks.json');

function readDecks(): Deck[] {
  const raw = JSON.parse(fs.readFileSync(decksPath, 'utf-8')) as {
    slug: string;
    title: string;
    description?: string;
    noindex?: boolean;
  }[];
  return raw.map((deck) => ({
    slug: deck.slug,
    title: deck.title,
    description: deck.description ?? '',
    url: `${presentacionesRoute}/${deck.slug}/`,
    noindex: deck.noindex ?? false,
  }));
}

/**
 * Agrupa las presentaciones como los cursos: los slugs `curso-*` son de
 * CyberUsuario y los que empiezan por un dominio (`cor-`, `adr-`...) son de
 * CyberGuardián. Lo que no encaja queda en "Otras".
 */
export function getDeckGroups(): DeckGroup[] {
  const decks = readDecks();
  const used = new Set<string>();
  const take = (match: (slug: string) => boolean) =>
    decks.filter((deck) => !used.has(deck.slug) && match(deck.slug)).map((deck) => (used.add(deck.slug), deck));

  const groups: DeckGroup[] = [
    { slug: 'cyberusuario', name: 'CyberUsuario', title: 'CyberUsuario', decks: take((s) => s.startsWith('curso-')) },
    ...domains.map((d) => ({
      slug: d.slug,
      name: d.name,
      title: d.title,
      decks: take((s) => s.startsWith(`${d.slug}-`)),
    })),
  ];
  groups.push({ slug: 'otras', name: 'Otras', title: 'Otras presentaciones', decks: take(() => true) });

  return groups.filter((group) => group.decks.length > 0);
}

// ─── Carga de trabajo de un curso (schema.org `courseWorkload`) ──────────────────

const contentRoot = path.join(process.cwd(), 'content', 'cyberacademy');
const slidesRoot = path.join(process.cwd(), 'cyberacademy', 'presentaciones', 'slides');
const WORDS_PER_MINUTE = 180;

/** Presentación del curso: `<dominio>-<curso>` o, en CyberUsuario, el slug del curso. */
function findCourseDeck(section: string, courseSlug: string) {
  const raw = JSON.parse(fs.readFileSync(decksPath, 'utf-8')) as { slug: string; entry: string }[];
  const candidates = [`${section}-${courseSlug}`, courseSlug, courseSlug.replace(/^curso-de-/, 'curso-')];
  return raw.find((deck) => candidates.includes(deck.slug));
}

function deckMinutes(entry: string): number {
  try {
    const markdown = fs.readFileSync(path.join(slidesRoot, '..', entry), 'utf-8');
    const match = /^duration:\s*(\d+)\s*min/m.exec(markdown);
    return match ? Number(match[1]) : 0;
  } catch {
    return 0;
  }
}

function readingMinutes(dir: string): number {
  let words = 0;
  const walk = (current: string) => {
    for (const item of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, item.name);
      if (item.isDirectory()) walk(full);
      else if (item.name.endsWith('.mdx')) {
        const text = fs.readFileSync(full, 'utf-8').replace(/^(import|export) .*$/gm, '');
        words += text.split(/\s+/).filter(Boolean).length;
      }
    }
  };
  walk(dir);
  return words / WORDS_PER_MINUTE;
}

const workloadCache = new Map<string, string | undefined>();

/**
 * Duración estimada del curso en ISO 8601 (p. ej. `PT1H5M`): lectura de todas sus
 * lecciones más la duración declarada de su presentación, redondeada a 5 minutos.
 * `undefined` si el curso no existe en `content/cyberacademy/<section>/<curso>`.
 */
export function getCourseWorkload(section: string, courseSlug: string): string | undefined {
  const key = `${section}/${courseSlug}`;
  if (workloadCache.has(key)) return workloadCache.get(key);
  const dir = path.join(contentRoot, section, courseSlug);
  let result: string | undefined;
  if (fs.existsSync(dir)) {
    const deck = findCourseDeck(section, courseSlug);
    const total = Math.max(5, Math.round((readingMinutes(dir) + (deck ? deckMinutes(deck.entry) : 0)) / 5) * 5);
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    result = `PT${hours ? `${hours}H` : ''}${minutes ? `${minutes}M` : ''}`;
  }
  workloadCache.set(key, result);
  return result;
}
