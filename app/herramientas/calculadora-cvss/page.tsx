import { ToolPageHeader } from '@/components/herramientas/tool-page-header';
import { ToolFullscreen } from '@/components/herramientas/tool-fullscreen';
import { ToolJsonLd } from '@/components/herramientas/tool-json-ld';
import { ToolFaq } from '@/components/herramientas/tool-faq';
import { toolMetadata } from '@/lib/herramientas/seo';
import { CvssCalculator } from './_components/cvss-calculator';

const title = 'Calculadora CVSS 4.0 y 3.1';
const description =
  'Calcula gratis la gravedad de una vulnerabilidad con CVSS 4.0 o 3.1: puntajes base, de amenaza y ambiental, cada métrica explicada en español, vector y reporte PDF.';
const path = '/calculadora-cvss';

export const generateMetadata = toolMetadata({ title, description, path });

export default function CalculadoraCvssPage() {
  return (
    <div className="flex flex-col space-y-8">
      <ToolJsonLd title={title} description={description} path={path} />
      <ToolPageHeader
        title="Calculadora CVSS 4.0 y 3.1"
        subtitle="Elige las métricas o pega un vector para obtener el puntaje de gravedad de una vulnerabilidad, con cada opción explicada en español."
      />

      <ToolFullscreen className="container mx-auto flex flex-col items-center px-4 py-8">
        <CvssCalculator />
      </ToolFullscreen>
      <ToolFaq path={path} />
    </div>
  );
}
