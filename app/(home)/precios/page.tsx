import { PricingTiers } from '@/components/pricing-tiers';
import { baseUrl, organizationRef, pageMetadata } from '@/lib/shared';
import { pricingJsonLd } from '@/lib/pricing';
import { jsonLdScript } from '@/lib/json-ld';
import { HeroGridPage } from '@/components/hero-grid-page';

export default function PreciosPage() {

  const jsonLd = pricingJsonLd({ baseUrl, pageUrl: `${baseUrl}/precios`, organizationRef });

  return (
    <HeroGridPage>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
      <main className="relative z-10 grow w-full max-w-(--fd-layout-width) mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold tracking-tight mb-4">Precios</h1>
          <p className="text-lg text-fd-muted-foreground max-w-2xl mx-auto">
            Planes de precios y opciones de pago
          </p>
        </div>

        <div className="max-w-5xl mx-auto">
          <PricingTiers />
        </div>
      </main>
    </HeroGridPage>
  );
}

export function generateMetadata() {
  return pageMetadata({
    path: '/precios',
    title: 'Precios',
    description: 'Planes de precios de DivisionCero: CyberAcademy (Free, Certificaciones, Medallas), CSaaS (Free, Starter, Pro) y Self-hosting.',
  });
}
