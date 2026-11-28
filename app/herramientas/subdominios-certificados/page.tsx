import { ToolPageHeader } from '@/components/herramientas/tool-page-header';
import { ToolFullscreen } from '@/components/herramientas/tool-fullscreen';
import { ToolJsonLd } from '@/components/herramientas/tool-json-ld';
import { ToolFaq } from '@/components/herramientas/tool-faq';
import { toolMetadata } from '@/lib/herramientas/seo';
import { CtSubdomains } from './_components/ct-subdomains';

const title = 'Subdominios por Certificados (CT)';
const description =
  'Descubre gratis los subdominios de un dominio con Certificate Transparency (crt.sh): certificados, emisores, vigencia y cuáles resuelven en DNS. Exporta CSV o PDF.';
const path = '/subdominios-certificados';

export const generateMetadata = toolMetadata({ title, description, path });

export default function SubdominiosCertificadosPage() {
  return (
    <div className="flex flex-col space-y-8">
      <ToolJsonLd title={title} description={description} path={path} />
      <ToolPageHeader
        title="Subdominios por Certificados (CT)"
        subtitle="Encuentra los subdominios que un dominio expuso al emitir certificados TLS públicos y detecta servicios olvidados en su superficie de ataque."
      />

      <ToolFullscreen className="container mx-auto flex flex-col items-center px-4 py-8">
        <CtSubdomains />
      </ToolFullscreen>
      <ToolFaq path={path} />
    </div>
  );
}
