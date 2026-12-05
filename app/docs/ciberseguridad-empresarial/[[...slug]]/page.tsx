
import { ciberseguridadEmpresarialSource, getCiberseguridadEmpresarialPageImage, getCiberseguridadEmpresarialPageMarkdownUrl } from '@/lib/source';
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
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { gitConfig, pageMetadata } from '@/lib/shared';
import { Feedback } from '@/components/feedback/client';
import { OpenAPIPage } from '@/components/api-page';
import { openapi } from '@/lib/openapi';

export default async function Page(props: PageProps<'/docs/ciberseguridad-empresarial/[[...slug]]'>) {
  const params = await props.params;
  const page = ciberseguridadEmpresarialSource.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;
  const markdownUrl = getCiberseguridadEmpresarialPageMarkdownUrl(page).url;
  // Las páginas de la referencia de la API llevan el spec que muestran
  const { preloaded } = await openapi.preloadOpenAPIPage(page);

  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      <div className="flex flex-row gap-2 items-center border-b pb-6">
        <MarkdownCopyButton markdownUrl={markdownUrl} />
        <ViewOptions
          markdownUrl={markdownUrl}
          githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/content/ciberseguridad-empresarial/${page.path}`}
        />
      </div>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            a: createRelativeLink(ciberseguridadEmpresarialSource, page),
            OpenAPIPage: (props) => <OpenAPIPage {...props} preloaded={preloaded} />,
          })}
        />
      </DocsBody>
      <Feedback />
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return ciberseguridadEmpresarialSource.generateParams();
}

export async function generateMetadata(props: PageProps<'/docs/ciberseguridad-empresarial/[[...slug]]'>): Promise<Metadata> {
  const params = await props.params;
  const page = ciberseguridadEmpresarialSource.getPage(params.slug);
  if (!page) notFound();

  return pageMetadata({
    markdownUrl: getCiberseguridadEmpresarialPageMarkdownUrl(page).url,
    // Sin traducción propia, la canónica es la versión en español.
    path: page.url,
    title: page.data.title,
    description: page.data.description ?? getOpenApiDescription(page.data),
    images: getCiberseguridadEmpresarialPageImage(page).url,
  });
}

/**
 * Las páginas generadas de la API (fumadocs-openapi) no traen `description`; se usa
 * el texto de la operación que el generador guarda en `_openapi.structuredData`.
 */
function getOpenApiDescription(data: unknown): string | undefined {
  const openapi = (data as { _openapi?: { structuredData?: { contents?: { content?: string }[] } } })._openapi;
  const text = openapi?.structuredData?.contents?.find((c) => c.content)?.content?.trim();
  if (!text) return undefined;
  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text;
}
