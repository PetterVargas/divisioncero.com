import Link from 'next/link';
import { releases } from '@/lib/source';
import { Rocket } from 'lucide-react';
import { pageMetadata } from '@/lib/shared';
import { blogJsonLd, jsonLdScript } from '@/lib/json-ld';

const releasesDescription = 'Lanzamientos y actualizaciones sobre la plataforma DivisionCero.';
import { HeroGridPage } from '@/components/hero-grid-page';


export default function ReleaseIndexPage() {
  const posts = releases.getPages();

  const sortedPosts = [...posts].sort((a, b) =>
    new Date(b.data.date).getTime() - new Date(a.data.date).getTime()
  );

  const jsonLd = blogJsonLd({
    name: 'Releases de DivisionCero',
    description: releasesDescription,
    path: '/releases',
    posts: sortedPosts.map((post) => ({ title: post.data.title, path: post.url, date: post.data.date })),
  });

  return (
    <HeroGridPage>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
      <main className="relative z-10 grow w-full max-w-(--fd-layout-width) mx-auto px-4 py-12">
        <div className="text-center mb-16">
          <div className="flex flex-col items-center justify-center mb-4">
            <div className="w-14 h-14 bg-fd-primary/10 rounded-lg flex items-center justify-center">
              <Rocket className="h-7 w-7 text-fd-primary" />
            </div>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">Lanzamientos</h1>
          <p className="text-lg text-fd-muted-foreground max-w-2xl mx-auto">
            Lanzamientos y actualizaciones sobre la plataforma
          </p>
        </div>

        <div className="max-w-3xl mx-auto flex flex-col gap-4">
          {sortedPosts.map((post) => (
            <Link
              key={post.url}
              href={post.url}
              title={post.data.title}
              className="block bg-fd-card rounded-lg shadow-sm border border-border hover:border-fd-foreground/20 hover:bg-muted/50 overflow-hidden transition-all duration-200"
            >
              <div className="p-5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <span className="inline-flex items-center justify-center shrink-0 text-xs font-mono font-semibold px-2 py-1 rounded-md bg-fd-primary/10 text-fd-primary w-fit">
                  {post.data.version}
                </span>
                <div className="flex-1">
                  <h2 className="text-lg font-semibold mb-1">{post.data.title}</h2>
                  <p className="text-xs line-clamp-2 text-fd-muted-foreground">{post.data.description}</p>
                </div>
                <p className="text-xs text-fd-muted-foreground shrink-0">
                  {new Date(post.data.date).toLocaleDateString('es-ES', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </HeroGridPage>
  );
}

export function generateMetadata() {
  return pageMetadata({
    path: '/releases',
    title: 'Releases',
    description: releasesDescription,
  });
}
