import { ToolPageHeader } from '@/components/herramientas/tool-page-header';
import { ToolFullscreen } from '@/components/herramientas/tool-fullscreen';
import { ToolJsonLd } from '@/components/herramientas/tool-json-ld';
import { ToolFaq } from '@/components/herramientas/tool-faq';
import { toolMetadata } from '@/lib/herramientas/seo';
import { JwtDecoder } from './_components/jwt-decoder';

const title = 'Decodificador JWT';
const description =
  'Decodifica un JSON Web Token gratis en tu navegador: ve sus claims y fechas, detecta fallos como alg none o tokens sin expiración y verifica la firma.';
const path = '/decodificador-jwt';

export const generateMetadata = toolMetadata({ title, description, path });

export default function DecodificadorJwtPage() {
  return (
    <div className="flex flex-col space-y-8">
      <ToolJsonLd title={title} description={description} path={path} />
      <ToolPageHeader
        title="Decodificador JWT"
        subtitle="Pega un token JWT para leer su encabezado y su contenido, revisar su seguridad y verificar la firma con un secreto o una clave pública."
      />

      <ToolFullscreen className="container mx-auto flex flex-col items-center px-4 py-8">
        <JwtDecoder />
      </ToolFullscreen>
      <ToolFaq path={path} />
    </div>
  );
}
