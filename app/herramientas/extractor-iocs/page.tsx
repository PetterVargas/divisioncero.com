import { ToolPageHeader } from '@/components/herramientas/tool-page-header';
import { ToolFullscreen } from '@/components/herramientas/tool-fullscreen';
import { ToolJsonLd } from '@/components/herramientas/tool-json-ld';
import { ToolFaq } from '@/components/herramientas/tool-faq';
import { toolMetadata } from '@/lib/herramientas/seo';
import { IocExtractor } from './_components/ioc-extractor';

const title = 'Extractor de IOCs';
const description =
  'Extrae gratis indicadores de compromiso de cualquier texto: URLs, dominios, IPs, correos, hashes, CVE y técnicas MITRE ATT&CK. Defang/refang y exporta a CSV o JSON.';
const path = '/extractor-iocs';

export const generateMetadata = toolMetadata({ title, description, path });

export default function ExtractorIocsPage() {
  return (
    <div className="flex flex-col space-y-8">
      <ToolJsonLd title={title} description={description} path={path} />
      <ToolPageHeader
        title="Extractor de IOCs"
        subtitle="Pega un informe de amenazas, un correo o un log y obtén en segundos la lista limpia de indicadores de compromiso, lista para investigar o compartir."
      />

      <ToolFullscreen className="container mx-auto flex flex-col items-center px-4 py-8">
        <IocExtractor />
      </ToolFullscreen>
      <ToolFaq path={path} />
    </div>
  );
}
