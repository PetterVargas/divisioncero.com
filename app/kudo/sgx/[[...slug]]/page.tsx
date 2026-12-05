
import { sgxSource, getSgxPageImage, getSgxPageMarkdownUrl, getBreadcrumbJsonLd, getSeoMeta, getTechArticleJsonLd } from '@/lib/kudo/source';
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
import { gitConfig, contentDir, sgxRoute, defaultOpenGraph } from '@/lib/kudo/shared';
export default async function Page(props: PageProps<'/kudo/sgx/[[...slug]]'>) {
  const params = await props.params;
  const page = sgxSource.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;
  const markdownUrl = getSgxPageMarkdownUrl(page).url;
  const breadcrumbJsonLd = getBreadcrumbJsonLd(sgxSource, page, 'SGX', sgxRoute);
  const articleJsonLd = getTechArticleJsonLd(page, getSeoMeta(sgxSource, page), 'sgx', markdownUrl);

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
            githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/${contentDir}/sgx/${page.path}`}
          />
        </div>
        <DocsBody>
          <MDX
            components={getMDXComponents({
              a: createRelativeLink(sgxSource, page),
            })}
          />
        </DocsBody>
      </DocsPage>
    </>
  );
}

export async function generateStaticParams() {
  return sgxSource.generateParams();
}

export async function generateMetadata(props: PageProps<'/kudo/sgx/[[...slug]]'>): Promise<Metadata> {
  const params = await props.params;
  const page = sgxSource.getPage(params.slug);
  if (!page) notFound();
  const { title, description } = getSeoMeta(sgxSource, page);

  return {
    title,
    description,
    alternates: {
      canonical: page.url,
      types: alternateTypes(getSgxPageMarkdownUrl(page).url, {}),
    },
    openGraph: {
      ...defaultOpenGraph,
      type: 'article',
      title,
      description,
      url: page.url,
      images: {
        url: getSgxPageImage(page).url,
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
