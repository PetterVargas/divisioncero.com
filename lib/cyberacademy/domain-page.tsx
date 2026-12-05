import {
  DocsBody, DocsDescription, DocsPage, DocsTitle,
  MarkdownCopyButton,
} from 'fumadocs-ui/layouts/docs/page';
import { ViewOptions } from '@/components/page-actions';
import { notFound } from 'next/navigation';
import { getMDXComponents } from '@/components/mdx';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { gitConfig, baseUrl, academyRoute, contentDir } from '@/lib/cyberacademy/shared';
import { getContentFlowNeighbours, allDomainSources, cyberusuarioSource, cyberguardianSource } from '@/lib/cyberacademy/source';
import { findDuplicateTitles, getSeoTitleAndDescription } from '@/lib/cyberacademy/seo-context';
import { buildPageMetadata } from '@/lib/cyberacademy/metadata';
import { JsonLd, courseJsonLd, collectionPageJsonLd, learningResourceJsonLd, breadcrumbJsonLd } from '@/lib/cyberacademy/json-ld';
import { getCourseWorkload } from '@/lib/cyberacademy/presentaciones';
import { getBreadcrumbItems } from 'fumadocs-core/breadcrumb';
import type { Metadata } from 'next';

type AnySource = {
  getPage: (slug?: string[]) => any;
  generateParams: () => any;
  getPageTree: () => any;
};

let duplicateTitles: Set<string> | undefined;
function getDuplicateTitles() {
  duplicateTitles ??= findDuplicateTitles(
    [cyberusuarioSource, cyberguardianSource, ...allDomainSources].flatMap(
      (source) => source.getPages() as { data: { title: string } }[],
    ),
  );
  return duplicateTitles;
}

function getSeo(source: AnySource, page: any) {
  return getSeoTitleAndDescription(page, source.getPageTree(), getDuplicateTitles());
}

/**
 * Portada de la ruta o dominio → CollectionPage; índice de un curso → Course;
 * cualquier otra página → LearningResource que forma parte de su curso.
 */
function pageJsonLd(
  page: { url: string; slugs: string[] },
  seo: ReturnType<typeof getSeo>,
  contentSlug: string,
  domainRootUrl: string | undefined,
) {
  const url = `${baseUrl}${page.url}`;
  if (page.slugs.length === 0) {
    return collectionPageJsonLd({ name: seo.title, description: seo.description, url });
  }
  if (seo.isCourseRoot || !seo.course) {
    return courseJsonLd({
      name: seo.title,
      description: seo.description,
      url,
      workload: getCourseWorkload(contentSlug, page.slugs[0]),
    });
  }
  return learningResourceJsonLd({
    name: seo.title,
    description: seo.description,
    url,
    courseName: seo.course,
    courseUrl: domainRootUrl ? `${baseUrl}${domainRootUrl}/${page.slugs[0]}` : undefined,
  });
}

type PageFns = {
  getPageImage: (page: any) => { url: string };
  getPageMarkdownUrl: (page: any) => { url: string; segments: string[] };
};

export async function renderDomainPage(
  source: AnySource,
  fns: PageFns,
  contentSlug: string,
  slug: string[] | undefined,
) {
  const page = source.getPage(slug);
  if (!page) notFound();
  const MDX = page.data.body;
  const markdownUrl = fns.getPageMarkdownUrl(page).url;
  const neighbours = getContentFlowNeighbours(page.url);
  const seo = getSeo(source, page);
  const domainRootUrl = source.getPage([])?.url;
  const breadcrumbItems = [
    { name: 'Inicio', url: `${baseUrl}${'/'}` },
    { name: 'CyberAcademy', url: `${baseUrl}${academyRoute}` },
    ...getBreadcrumbItems(page.url, source.getPageTree(), {
      includeRoot: { url: domainRootUrl },
      includePage: true,
    }),
  ];

  return (
    <>
      <JsonLd data={pageJsonLd(page, seo, contentSlug, domainRootUrl)} />
      <JsonLd
        data={breadcrumbJsonLd(
          breadcrumbItems.map((item) => ({ name: String(item.name), url: item.url })),
          page.url,
        )}
      />
      <DocsPage
        toc={page.data.toc}
        full={page.data.full}
        footer={{ items: neighbours }}
      >
        <DocsTitle>{page.data.title}</DocsTitle>
        <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
        <div className="flex flex-row gap-2 items-center border-b pb-6">
          <MarkdownCopyButton markdownUrl={markdownUrl} />
          <ViewOptions
            markdownUrl={markdownUrl}
            githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/${contentDir}/${contentSlug}/${page.path}`}
          />
        </div>
        <DocsBody>
          <MDX components={getMDXComponents({ a: createRelativeLink(source as any, page) })} />
        </DocsBody>
      </DocsPage>
    </>
  );
}

export async function generateDomainMetadata(
  source: AnySource,
  fns: PageFns,
  slug: string[] | undefined,
): Promise<Metadata> {
  const page = source.getPage(slug);
  if (!page) notFound();
  const seo = getSeo(source, page);
  return buildPageMetadata({
    title: seo.title,
    description: seo.description,
    path: page.url,
    image: fns.getPageImage(page).url,
    markdownUrl: fns.getPageMarkdownUrl(page).url,
  });
}
