
import { frameworkSource, getFrameworkPageImage, getFrameworkPageMarkdownUrl, getBreadcrumbJsonLd, getSeoMeta, getTechArticleJsonLd } from '@/lib/kudo/source';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
} from 'fumadocs-ui/layouts/docs/page';
import { ViewOptions } from '@/components/page-actions';
import { notFound } from 'next/navigation';
import { getMDXComponents } from '@/components/mdx';
import type { Metadata } from 'next';
import { alternateTypes } from '@/lib/shared';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { gitConfig, contentDir, frameworkRoute, defaultOpenGraph } from '@/lib/kudo/shared';
export default async function Page(props: PageProps<'/kudo/framework/[[...slug]]'>) {
  const params = await props.params;
  const page = frameworkSource.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;
  const markdownUrl = getFrameworkPageMarkdownUrl(page).url;
  const breadcrumbJsonLd = getBreadcrumbJsonLd(frameworkSource, page, 'Framework', frameworkRoute);
  const articleJsonLd = getTechArticleJsonLd(page, getSeoMeta(frameworkSource, page), 'framework', markdownUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <DocsPage toc={page.data.toc} full={page.data.full}>
        <DocsTitle>{page.data.title}</DocsTitle>
        <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
        <div className="flex flex-row gap-2 items-center border-b pb-6">
          <MarkdownCopyButton markdownUrl={markdownUrl} />
          <ViewOptions
            markdownUrl={markdownUrl}
            githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/${contentDir}/framework/${page.path}`}
          />
        </div>
        <DocsBody>
          <MDX
            components={getMDXComponents({
              a: createRelativeLink(frameworkSource, page),
            })}
          />
        </DocsBody>
      </DocsPage>
    </>
  );
}

export async function generateStaticParams() {
  return frameworkSource.generateParams();
}

export async function generateMetadata(props: PageProps<'/kudo/framework/[[...slug]]'>): Promise<Metadata> {
  const params = await props.params;
  const page = frameworkSource.getPage(params.slug);
  if (!page) notFound();
  const { title, description } = getSeoMeta(frameworkSource, page);

  return {
    title,
    description,
    alternates: {
      canonical: page.url,
      types: alternateTypes(getFrameworkPageMarkdownUrl(page).url, {}),
    },
    openGraph: {
      ...defaultOpenGraph,
      type: 'article',
      title,
      description,
      url: page.url,
      images: {
        url: getFrameworkPageImage(page).url,
        width: 1200,
        height: 630,
        alt: title,
      },
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}
