import { ToolPageHeader } from '@/components/herramientas/tool-page-header';
import { ToolFullscreen } from '@/components/herramientas/tool-fullscreen';
import { ToolJsonLd } from '@/components/herramientas/tool-json-ld';
import { ToolFaq } from '@/components/herramientas/tool-faq';
import { toolMetadata } from '@/lib/herramientas/seo';
import { SubnetCalculator } from './_components/subnet-calculator';

const title = 'Calculadora de Subredes CIDR';
const description =
  'Calcula gratis subredes IPv4 e IPv6: red, máscara, broadcast, hosts utilizables, división en subredes, conversión de rangos a CIDR y si una IP pertenece a una red.';
const path = '/calculadora-subredes';

export const generateMetadata = toolMetadata({ title, description, path });

export default function CalculadoraSubredesPage() {
  return (
    <div className="flex flex-col space-y-8">
      <ToolJsonLd title={title} description={description} path={path} />
      <ToolPageHeader
        title="Calculadora de Subredes CIDR"
        subtitle="Calcula redes IPv4 e IPv6, divídelas en subredes y convierte rangos a bloques CIDR para firewalls, listas de acceso o SPF."
      />

      <ToolFullscreen className="container mx-auto flex flex-col items-center px-4 py-8">
        <SubnetCalculator />
      </ToolFullscreen>
      <ToolFaq path={path} />
    </div>
  );
}
