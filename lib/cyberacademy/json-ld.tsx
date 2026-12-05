import { appName, baseUrl, academyUrl } from './shared';
import { organizationId, organizationRef, logoUrl, socialProfiles, websiteId } from '@/lib/shared';

/**
 * CyberAcademy es una EducationalOrganization propia, pero parte de DivisionCero
 * (`parentOrganization` → el `@id` de la Organization del layout raíz): así los
 * buscadores y los LLM la relacionan con la misma entidad en vez de con otra.
 */
export const academyId = `${academyUrl}#organization`;

const academyRef = { '@type': 'EducationalOrganization', '@id': academyId, name: appName, url: academyUrl };

export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    '@id': academyId,
    name: appName,
    alternateName: 'CyberAcademy DivisionCero',
    description: 'Cursos gratuitos de ciberseguridad en español, organizados según los dominios del Kudo Framework.',
    url: academyUrl,
    logo: logoUrl,
    inLanguage: 'es',
    parentOrganization: { '@id': organizationId },
    sameAs: socialProfiles,
  };
}

/**
 * Curso. Google exige `offers` y, en `hasCourseInstance`, `courseMode` y
 * `courseWorkload` (o `courseSchedule`) para mostrarlo como resultado enriquecido.
 */
export function courseJsonLd(opts: { name: string; description?: string; url: string; workload?: string }) {
  const { name, description, url, workload } = opts;
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name,
    description: description || name,
    url,
    inLanguage: 'es',
    provider: academyRef,
    publisher: organizationRef,
    offers: {
      '@type': 'Offer',
      category: 'Free',
      price: 0,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url,
    },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'Online',
      inLanguage: 'es',
      ...(workload ? { courseWorkload: workload } : {}),
    },
    isAccessibleForFree: true,
  };
}

/** Portada de una ruta o dominio: la colección de sus cursos, no un curso en sí. */
export function collectionPageJsonLd(opts: { name: string; description?: string; url: string }) {
  const { name, description, url } = opts;
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description: description || name,
    url,
    inLanguage: 'es',
    isPartOf: { '@type': 'WebSite', '@id': websiteId },
    publisher: academyRef,
    isAccessibleForFree: true,
  };
}

export function learningResourceJsonLd(opts: {
  name: string;
  description?: string;
  url: string;
  courseName: string;
  courseUrl?: string;
}) {
  const { name, description, url, courseName, courseUrl } = opts;
  return {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name,
    description: description || name,
    url,
    inLanguage: 'es',
    isAccessibleForFree: true,
    isPartOf: {
      '@type': 'Course',
      name: courseName,
      ...(courseUrl ? { url: courseUrl } : {}),
      provider: academyRef,
    },
    provider: academyRef,
  };
}

/**
 * Google exige `item` (URL) en cada elemento salvo el último. Las carpetas de
 * módulo del árbol de fumadocs no tienen página propia, así que se omiten en vez
 * de publicarlas sin URL; `currentUrl` asegura la URL del último elemento.
 */
export function breadcrumbJsonLd(items: { name: string; url?: string }[], currentUrl?: string) {
  const absolute = (url: string) => (url.startsWith('http') ? url : `${baseUrl}${url}`);
  const crumbs = items
    .map((item, i) => ({ name: item.name, url: item.url ?? (i === items.length - 1 ? currentUrl : undefined) }))
    .filter((item): item is { name: string; url: string } => Boolean(item.url))
    .map((item) => ({ name: item.name, url: absolute(item.url) }))
    // Sin repetir la misma URL dos veces seguidas (p. ej. carpeta e índice del módulo).
    .filter((item, i, all) => i === 0 || all[i - 1].url !== item.url);

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function JsonLd({ data }: { data: object }) {
  return (
    // eslint-disable-next-line react/no-danger
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
