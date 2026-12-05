import type { Metadata } from 'next';

export const appName = 'DivisionCero';

export const appDescription = 'Simplificando juntos la Ciberseguridad de LatAm';

const whatsappNumber = '573046307327';

export function whatsappUrl(message: string) {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://divisioncero.com';

export const cyberacademyRoute = '/docs/cyberacademy';
export const cyberacademyImageRoute = '/og/cyberacademy';
export const cyberacademyContentRoute = '/llms.mdx/cyberacademy';

export const ciberseguridadEmpresarialRoute = '/docs/ciberseguridad-empresarial';
export const ciberseguridadEmpresarialImageRoute = '/og/ciberseguridad-empresarial';
export const ciberseguridadEmpresarialContentRoute = '/llms.mdx/ciberseguridad-empresarial';

export const selfHostingRoute = '/docs/self-hosting';
export const selfHostingImageRoute = '/og/self-hosting';
export const selfHostingContentRoute = '/llms.mdx/self-hosting';

export const homeImageRoute = '/og/home/image.png';
export const blogImageRoute = '/og/blog';
export const blogContentRoute = '/llms.mdx/blog';
export const releasesImageRoute = '/og/releases';
export const releasesContentRoute = '/llms.mdx/releases';

export const gitConfig = {
  user: 'PetterVargas',
  repo: 'divisioncero.com',
  branch: 'main',
};

export const rssAlternateTypes = {
  'application/rss+xml': [{ title: appName, url: `${baseUrl}/rss.xml` }],
};

// ─── Entidades de schema.org ──────────────────────────────────────────────────
// Un único `@id` por entidad: cada página (Kudo, CyberAcademy, blog...) apunta a la
// misma Organization en vez de declarar otra, así Google y los LLM la reconocen
// como una sola entidad.

/** `@id` de la Organization DivisionCero (declarada completa en app/layout.tsx). */
export const organizationId = `${baseUrl}/#organization`;
/** `@id` del WebSite divisioncero.com. */
export const websiteId = `${baseUrl}/#website`;
export const logoUrl = `${baseUrl}/android-chrome-512x512.png`;

export const socialProfiles = [
  'https://x.com/divisioncero',
  'https://github.com/PetterVargas',
  'https://linkedin.com/company/divisioncero',
  'https://facebook.com/divisioncerocom',
  'https://instagram.com/divisioncero',
  'https://youtube.com/@divisioncero',
  'https://tiktok.com/@divisioncero',
  'https://discord.com/invite/RPxQTPBfvG',
];

/** Referencia a la Organization, con lo mínimo que Google pide al `publisher`. */
export const organizationRef = {
  '@type': 'Organization',
  '@id': organizationId,
  name: appName,
  url: baseUrl,
  logo: { '@type': 'ImageObject', url: logoUrl, width: 512, height: 512 },
};

/** Autores conocidos: el nombre del frontmatter se completa con su URL. */
const knownAuthors: Record<string, { url: string }> = {
  'Peter Vargas': { url: 'https://petervargas.com' },
};

export function personJsonLd(name: string) {
  return { '@type': 'Person', name, ...knownAuthors[name] };
}

/**
 * Tipos de `alternates`: el feed RSS y, si la página la tiene, su versión en
 * Markdown (`<link rel="alternate" type="text/markdown">`) para agentes y LLM.
 */
export function alternateTypes(
  markdownUrl?: string,
  rss: Record<string, { title: string; url: string }[]> = rssAlternateTypes,
) {
  return markdownUrl ? { ...rss, 'text/markdown': `${baseUrl}${markdownUrl}` } : rss;
}

/**
 * Builds consistent canonical + Open Graph + Twitter Card metadata for a page.
 * Pages that don't pass `images` get the site-wide default (`homeImageRoute`).
 *
 * Next.js reemplaza `alternates`, `openGraph` y `twitter` completos por segmento
 * (no los fusiona con el layout), así que aquí se repiten title/description,
 * siteName/locale y el feed RSS para que no se pierdan.
 */
export function pageMetadata({
  path,
  title,
  description,
  images = homeImageRoute,
  type = 'website',
  publishedTime,
  authors,
  robots,
  markdownUrl,
}: {
  /** Ruta de la página. */
  path: string;
  /** Ruta de la versión en Markdown de la página, si la tiene. */
  markdownUrl?: string;
  title: string;
  description?: string;
  images?: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  authors?: string[];
  robots?: Metadata['robots'];
}): Metadata {
  const canonical = path;
  return {
    title,
    description,
    alternates: {
      canonical,
      types: alternateTypes(markdownUrl),
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}${canonical}`,
      siteName: appName,
      locale: 'es_419',
      type,
      ...(publishedTime ? { publishedTime } : {}),
      ...(authors ? { authors } : {}),
      images,
    },
    twitter: {
      card: 'summary_large_image',
      site: '@divisioncero',
      title,
      description,
      images,
    },
    ...(robots ? { robots } : {}),
  };
}

export const cookieConsentKey = 'dc-cookie-consent';

/** ID de la etiqueta de Google (GA4 → flujo "Portal DivisionCero", G-5KWQPXJPX4). */
export const googleTagId = 'G-ECH7HX0T7L';
