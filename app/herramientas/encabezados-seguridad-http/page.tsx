import { ToolPageHeader } from '@/components/herramientas/tool-page-header';
import { ToolFullscreen } from '@/components/herramientas/tool-fullscreen';
import { ToolJsonLd } from '@/components/herramientas/tool-json-ld';
import { ToolFaq } from '@/components/herramientas/tool-faq';
import { toolMetadata } from '@/lib/herramientas/seo';
import { SecurityHeadersChecker } from './_components/security-headers-checker';

const title = 'Encabezados de Seguridad HTTP';
const description =
  'Revisa gratis los encabezados de seguridad de un sitio web: HSTS, CSP, X-Frame-Options, cookies seguras y más, con nota de A+ a F, recomendaciones y reporte PDF.';
const path = '/encabezados-seguridad-http';

export const generateMetadata = toolMetadata({ title, description, path });

export default function EncabezadosSeguridadHttpPage() {
  return (
    <div className="flex flex-col space-y-8">
      <ToolJsonLd title={title} description={description} path={path} />
      <ToolPageHeader
        title="Encabezados de Seguridad HTTP"
        subtitle="Comprueba si un sitio web le pide al navegador las protecciones básicas contra XSS, clickjacking, robo de sesión y conexiones sin cifrar."
      />

      <ToolFullscreen className="container mx-auto flex flex-col items-center px-4 py-8">
        <SecurityHeadersChecker />
      </ToolFullscreen>
      <ToolFaq path={path} />
    </div>
  );
}
