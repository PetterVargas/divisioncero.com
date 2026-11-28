import { ToolPageHeader } from '@/components/herramientas/tool-page-header';
import { ToolFullscreen } from '@/components/herramientas/tool-fullscreen';
import { ToolJsonLd } from '@/components/herramientas/tool-json-ld';
import { ToolFaq } from '@/components/herramientas/tool-faq';
import { toolMetadata } from '@/lib/herramientas/seo';
import { EmailSecurityChecker } from './_components/email-security-checker';

const title = 'Seguridad del Correo de un Dominio';
const description =
  'Revisa gratis SPF, DKIM, DMARC, MX, MTA-STS, TLS-RPT, BIMI y DNSSEC de un dominio, con una nota de 0 a 100 y recomendaciones para evitar la suplantación.';
const path = '/seguridad-correo-dominio';

export const generateMetadata = toolMetadata({ title, description, path });

export default function SeguridadCorreoDominioPage() {
  return (
    <div className="flex flex-col space-y-8">
      <ToolJsonLd title={title} description={description} path={path} />
      <ToolPageHeader
        title="Seguridad del Correo de un Dominio"
        subtitle="Comprueba si un dominio está protegido contra la suplantación de correo: SPF, DKIM, DMARC, cifrado en tránsito y más, en una sola revisión."
      />

      <ToolFullscreen className="container mx-auto flex flex-col items-center px-4 py-8">
        <EmailSecurityChecker />
      </ToolFullscreen>
      <ToolFaq path={path} />
    </div>
  );
}
