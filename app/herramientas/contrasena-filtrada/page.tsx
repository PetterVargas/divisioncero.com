import { ToolPageHeader } from '@/components/herramientas/tool-page-header';
import { ToolFullscreen } from '@/components/herramientas/tool-fullscreen';
import { ToolJsonLd } from '@/components/herramientas/tool-json-ld';
import { ToolFaq } from '@/components/herramientas/tool-faq';
import { toolMetadata } from '@/lib/herramientas/seo';
import { PwnedPasswordChecker } from './_components/pwned-password-checker';

const title = '¿Mi Contraseña Está Filtrada?';
const description =
  'Comprueba gratis si tu contraseña aparece en filtraciones de datos sin enviarla: usa k-anonimato con Pwned Passwords y solo comparte 5 caracteres de su hash.';
const path = '/contrasena-filtrada';

export const generateMetadata = toolMetadata({ title, description, path });

export default function ContrasenaFiltradaPage() {
  return (
    <div className="flex flex-col space-y-8">
      <ToolJsonLd title={title} description={description} path={path} />
      <ToolPageHeader
        title="¿Mi Contraseña Está Filtrada?"
        subtitle="Descubre si una contraseña aparece entre los cientos de millones de contraseñas expuestas en filtraciones de datos, sin que salga de tu navegador."
      />

      <ToolFullscreen className="container mx-auto flex flex-col items-center px-4 py-8">
        <PwnedPasswordChecker />
      </ToolFullscreen>
      <ToolFaq path={path} />
    </div>
  );
}
