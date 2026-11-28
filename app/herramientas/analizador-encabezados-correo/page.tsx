import { ToolPageHeader } from '@/components/herramientas/tool-page-header';
import { ToolFullscreen } from '@/components/herramientas/tool-fullscreen';
import { ToolJsonLd } from '@/components/herramientas/tool-json-ld';
import { ToolFaq } from '@/components/herramientas/tool-faq';
import { toolMetadata } from '@/lib/herramientas/seo';
import { EmailHeaderAnalyzer } from './_components/email-header-analyzer';

const title = 'Analizador de Encabezados de Correo';
const description =
  'Analiza gratis el encabezado de un correo: ruta de servidores, IP de origen, SPF, DKIM y DMARC, y señales de suplantación o phishing. Todo en tu navegador.';
const path = '/analizador-encabezados-correo';

export const generateMetadata = toolMetadata({ title, description, path });

export default function AnalizadorEncabezadosCorreoPage() {
  return (
    <div className="flex flex-col space-y-8">
      <ToolJsonLd title={title} description={description} path={path} />
      <ToolPageHeader
        title="Analizador de Encabezados de Correo"
        subtitle="Pega el encabezado original de un correo sospechoso y descubre por qué servidores pasó, desde qué IP salió y si SPF, DKIM y DMARC lo autenticaron."
      />

      <ToolFullscreen className="container mx-auto flex flex-col items-center px-4 py-8">
        <EmailHeaderAnalyzer />
      </ToolFullscreen>
      <ToolFaq path={path} />
    </div>
  );
}
