/**
 * Planes y precios (USD) de DivisionCero. Datos sin React para que los use tanto
 * el componente de cliente `PricingTiers` como el JSON-LD de /precios, que se
 * genera en el servidor.
 */
const cyberacademyUrl = '/cyberacademy';

export type Billing = 'monthly' | 'annual';
/** Una característica puede enlazar a otra página del sitio. */
export type Feature = string | { text: string; href: string };

const baseSkus: Feature = { text: 'Tener en cuenta los SKU base del plan', href: '/legal/terminos-de-servicio' };
export type Model = 'cyberacademy' | 'csaas' | 'self-hosting';

export interface Tier {
  name: string;
  /** Sin monthlyPrice (y con annualTotal), el plan solo se ofrece con facturación anual. */
  monthlyPrice?: number;
  annualTotal?: number;
  /** Texto en lugar del precio, p. ej. "Gratis" o "A medida". */
  priceLabel?: string;
  badge: string;
  cta: string;
  /** Sin href, el botón abre WhatsApp para comprar el plan con la facturación elegida. */
  href?: string;
  /** Mensaje de WhatsApp (en español; se traduce al mostrarse). */
  whatsapp?: string;
  external?: boolean;
  /** Dónde se compra en la plataforma, cuando el checkout está habilitado. */
  checkout?: { account: 'personal'; plans: { monthly?: string; annual: string } } | { account: 'team' };
  highlighted: boolean;
  features: Feature[];
}

export const models: { id: Model; label: string; tiers: Tier[] }[] = [
  {
    id: 'cyberacademy',
    label: 'CyberAcademy',
    tiers: [
      {
        name: 'Free',
        priceLabel: 'Gratis',
        badge: 'Cursos gratuitos y open-source',
        cta: 'Ir a CyberAcademy',
        href: cyberacademyUrl,
        highlighted: false,
        features: [
          '+ de 35 cursos gratuitos de Ciberseguridad',
          'Contenido open-source',
          'Rutas de aprendizaje con casos reales',
          'Ruta de aprendizaje CyberUsuario',
          'Ruta de aprendizaje CyberGuardián',
        ],
      },
      {
        name: 'Certificaciones',
        monthlyPrice: 7.99,
        annualTotal: 35.88,
        badge: 'Popular · Valida lo que aprendes',
        cta: 'Obtener Certificaciones',
        checkout: {
          account: 'personal',
          plans: { monthly: 'certificaciones-monthly', annual: 'certificaciones-yearly' },
        },
        highlighted: true,
        features: [
          'Todo lo del plan Free',
          'Evaluaciones de los cursos',
          'Diploma de los cursos',
          '+ de 37 certificaciones',
          'Validación de certificado',
        ],
      },
      {
        name: 'Medallas',
        annualTotal: 239.88,
        badge: 'Certificaciones y medallas físicas',
        cta: 'Obtener Medallas',
        checkout: { account: 'personal', plans: { annual: 'medallas-yearly' } },
        highlighted: false,
        features: ['Todo lo del plan Certificaciones', 'Medallas físicas'],
      },
    ],
  },
  {
    id: 'csaas',
    label: 'CSaaS',
    tiers: [
      {
        name: 'Free',
        priceLabel: 'Gratis',
        badge: 'Plan para comenzar',
        cta: 'Comenzar gratis',
        href: 'https://app.divisioncero.com/home',
        highlighted: false,
        features: [
          'Seguimiento informático con Conan',
          'Kudo, cumplimiento en Ciberseguridad',
          'Herramientas',
          'Recursos',
          'Cursos base de cumplimiento',
          'Cursos enfocados en el usuario final',
          'Cursos focalizados en Ciberseguridad',
        ],
      },
      {
        name: 'Starter',
        monthlyPrice: 53.99,
        annualTotal: 239.88,
        badge: 'Popular · Plan para pequeñas y medianas empresas · Solo aplica para empresas de hasta 50 colaboradores',
        cta: 'Comenzar con Starter',
        checkout: { account: 'team' },
        highlighted: true,
        features: [
          'Modelo de Maduración de Ciberseguridad',
          'Automatizaciones de protecciones de identidad',
          'Optimización BaU para cobertura en cumplimiento de Ciberseguridad',
          'Centro de confianza para sus clientes',
          baseSkus,
        ],
      },
      {
        name: 'Pro',
        monthlyPrice: 224.99,
        annualTotal: 999,
        badge: 'Para compañías de + de 50 colaboradores',
        cta: 'Comenzar con Pro',
        checkout: { account: 'team' },
        highlighted: false,
        features: [
          'Todo lo del plan Starter',
          'Más de 50 colaboradores',
          'Single Sign-On (SSO)',
          'Soporte prioritario y acompañamiento directo del equipo de DivisionCero',
          'Planteamiento de características para el roadmap',
          baseSkus,
        ],
      },
    ],
  },
  {
    id: 'self-hosting',
    label: 'Self-hosting',
    tiers: [
      {
        name: 'Community',
        priceLabel: 'Gratis',
        badge: 'Versión comunitaria · Hasta 9 colaboradores',
        cta: 'Ver en GitHub',
        href: 'https://github.com/PetterVargas/divisioncero',
        external: true,
        highlighted: false,
        features: [
          'Self-hosting en tu infraestructura',
          'Versión Community open-source',
          'Hasta 9 colaboradores',
          'No aplica para empresas con ingresos anuales de más de 100K USD',
        ],
      },
      {
        name: 'Empresa de 10 a 50',
        monthlyPrice: 112.99,
        annualTotal: 499,
        badge: 'Popular · Empresas de 10 a 50 colaboradores',
        cta: 'Contactar por WhatsApp',
        whatsapp: 'Hola DivisionCero, estoy interesado en el plan self-hosting para empresas de 10 a 50 colaboradores',
        checkout: { account: 'team' },
        external: true,
        highlighted: true,
        features: ['Self-hosting en tu infraestructura', 'De 10 a 50 colaboradores'],
      },
      {
        name: 'Empresa más de 50',
        monthlyPrice: 224.99,
        annualTotal: 999,
        badge: 'Empresas con más de 50 colaboradores',
        cta: 'Contactar por WhatsApp',
        whatsapp: 'Hola DivisionCero, estoy interesado en el plan self-hosting para empresas de más de 50 colaboradores',
        checkout: { account: 'team' },
        external: true,
        highlighted: false,
        features: [
          'Self-hosting en tu infraestructura',
          'Más de 50 colaboradores',
          'Single Sign-On (SSO)',
        ],
      },
    ],
  },
];

const modelDescriptions: Record<Model, string> = {
  cyberacademy: 'Cursos de ciberseguridad en español: gratis y open-source, con certificaciones y medallas de pago.',
  csaas: 'Ciberseguridad como Servicio (CSaaS) para empresas en la plataforma DivisionCero.',
  'self-hosting': 'DivisionCero instalado en la infraestructura propia de la empresa.',
};

/**
 * Datos estructurados de /precios: un Product por modelo con una Offer por plan y
 * facturación (mensual y anual), en USD, tal como los muestra la tabla.
 */
export function pricingJsonLd(opts: { baseUrl: string; pageUrl: string; organizationRef: object }) {
  const { baseUrl, pageUrl, organizationRef } = opts;
  const price = (name: string, value: number, billing?: Billing) => ({
    '@type': 'Offer',
    name,
    price: value,
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
    url: pageUrl,
    ...(billing
      ? {
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price: value,
            priceCurrency: 'USD',
            billingDuration: billing === 'monthly' ? 'P1M' : 'P1Y',
            unitCode: billing === 'monthly' ? 'MON' : 'ANN',
          },
        }
      : {}),
  });

  return {
    '@context': 'https://schema.org',
    '@graph': models.map((model) => ({
      '@type': 'Product',
      name: model.id === 'cyberacademy' ? 'CyberAcademy' : `DivisionCero ${model.label}`,
      description: modelDescriptions[model.id],
      brand: organizationRef,
      url: model.id === 'cyberacademy' ? `${baseUrl}${cyberacademyUrl}` : pageUrl,
      offers: model.tiers.flatMap((tier) => {
        if (tier.priceLabel === 'Gratis') return [price(tier.name, 0)];
        return [
          ...(tier.monthlyPrice !== undefined ? [price(`${tier.name} (mensual)`, tier.monthlyPrice, 'monthly')] : []),
          ...(tier.annualTotal !== undefined ? [price(`${tier.name} (anual)`, tier.annualTotal, 'annual')] : []),
        ];
      }),
    })),
  };
}
