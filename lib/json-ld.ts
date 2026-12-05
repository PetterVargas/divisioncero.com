import { baseUrl, organizationRef, personJsonLd } from '@/lib/shared';
import { getGitLastModified } from '@/lib/git';

/**
 * BlogPosting de un artículo del blog o de unas notas de lanzamiento: autor con
 * URL, `publisher` enlazado a la Organization, `dateModified` desde git y la
 * versión en Markdown como `encoding` para agentes y LLM.
 */
export function blogPostingJsonLd(opts: {
  title: string;
  description?: string;
  /** Ruta de la página. */
  path: string;
  date: string | Date;
  author?: string;
  /** Ruta de la imagen OG. */
  image: string;
  /** Ruta de la versión en Markdown. */
  markdownUrl: string;
  /** Archivo fuente en el repositorio, para la fecha de modificación. */
  sourceFile: string;
  /** Ruta del índice (blog o releases) del que forma parte. */
  blogPath: string;
}) {
  const url = `${baseUrl}${opts.path}`;
  const datePublished = new Date(opts.date).toISOString();
  // Última edición del archivo en git; nunca anterior a la publicación.
  const modified = getGitLastModified(opts.sourceFile)?.toISOString();
  const dateModified = modified && modified > datePublished ? modified : datePublished;

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: opts.title,
    description: opts.description,
    url,
    datePublished,
    dateModified,
    inLanguage: 'es',
    author: opts.author ? personJsonLd(opts.author) : organizationRef,
    publisher: organizationRef,
    image: `${baseUrl}${opts.image}`,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    isPartOf: { '@type': 'Blog', '@id': `${baseUrl}${opts.blogPath}#blog` },
    encoding: {
      '@type': 'MediaObject',
      encodingFormat: 'text/markdown',
      contentUrl: `${baseUrl}${opts.markdownUrl}`,
    },
  };
}

/** Índice del blog o de releases: Blog con sus entradas. */
export function blogJsonLd(opts: {
  name: string;
  description: string;
  /** Ruta del índice. */
  path: string;
  posts: { title: string; path: string; date: string | Date }[];
}) {
  const url = `${baseUrl}${opts.path}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${url}#blog`,
    name: opts.name,
    description: opts.description,
    url,
    inLanguage: 'es',
    publisher: organizationRef,
    blogPost: opts.posts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.title,
      url: `${baseUrl}${post.path}`,
      datePublished: new Date(post.date).toISOString(),
    })),
  };
}

/** `<script type="application/ld+json">` con los datos. */
export function jsonLdScript(data: object) {
  return { __html: JSON.stringify(data) };
}
