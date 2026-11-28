import { ToolPageHeader } from '@/components/herramientas/tool-page-header';
import { ToolFullscreen } from '@/components/herramientas/tool-fullscreen';
import { ToolJsonLd } from '@/components/herramientas/tool-json-ld';
import { ToolFaq } from '@/components/herramientas/tool-faq';
import { toolMetadata } from '@/lib/herramientas/seo';
import { UrlAnalyzer } from './_components/url-analyzer';

const title = 'Analizador de URL Sospechosa';
const description =
  'Analiza gratis un enlace sospechoso sin abrirlo: dominio real, homógrafos, trucos con @, acortadores, redirecciones escondidas, rastreadores y antigüedad del dominio.';
const path = '/analizador-url';

export const generateMetadata = toolMetadata({ title, description, path });

export default function AnalizadorUrlPage() {
  return (
    <div className="flex flex-col space-y-8">
      <ToolJsonLd title={title} description={description} path={path} />
      <ToolPageHeader
        title="Analizador de URL Sospechosa"
        subtitle="Pega un enlace que recibiste por correo, SMS o WhatsApp y descubre a dónde lleva de verdad antes de abrirlo."
      />

      <ToolFullscreen className="container mx-auto flex flex-col items-center px-4 py-8">
        <UrlAnalyzer />
      </ToolFullscreen>
      <ToolFaq path={path} />
    </div>
  );
}
