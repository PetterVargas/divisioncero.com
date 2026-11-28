'use client';
import { resourceLinks } from '@/app/layout.config';
import { Globe } from 'lucide-react';
import { AskAI } from '@/components/ask-ai';

interface FooterLink {
  text: string;
  url: string;
  title?: string;
}

const footerColumns: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Productos',
    links: [
      { text: 'CyberAcademy', url: '/cyberacademy' },
      { text: 'Framework Kudo', url: '/kudo' },
      { text: 'Ciberseguridad Empresarial', url: '/docs/ciberseguridad-empresarial' },
      { text: 'Self-hosting', url: '/docs/self-hosting', title: 'Self-hosting de DivisionCero' },
      { text: 'Herramientas', url: '/herramientas', title: 'Herramientas de Ciberseguridad' },
    ],
  },
  {
    title: 'CyberAcademy',
    links: [
      { text: 'Cursos', url: '/cyberacademy/cursos', title: 'Cursos de CyberAcademy' },
      { text: 'CyberUsuario', url: '/cyberacademy/cyberusuario' },
      { text: 'CyberGuardián', url: '/cyberacademy/cyberguardian' },
    ],
  },
  {
    title: 'Kudo',
    links: [
      { text: 'Framework', url: '/kudo/framework/overview', title: 'Framework Kudo' },
      { text: 'OSCAL', url: '/kudo/framework/oscal' },
      { text: 'SGX', url: '/kudo/sgx' },
      { text: 'Cuestionarios', url: '/kudo/framework/cuestionarios', title: 'Cuestionarios de Kudo' },
    ],
  },
  {
    title: 'Recursos',
    links: resourceLinks.map((item) => ({ text: item.text, url: item.url, title: item.menu.title })),
  },
  {
    title: 'Acerca de',
    links: [
      { text: 'Documentación', url: '/docs' },
      { text: 'Filosofía', url: '/blog/filosofia-divisioncero', title: 'Filosofía de DivisionCero' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { text: 'Términos de Servicio', url: '/legal/terminos-de-servicio' },
      { text: 'Política de Privacidad', url: '/legal/politica-de-privacidad' },
      { text: 'Política de Cookies', url: '/legal/politica-de-cookies' },
      { text: 'Centro de Confianza', url: 'https://trust.divisioncero.com' },
    ],
  },
  {
    title: 'Cuenta',
    links: [
      { text: 'Iniciar sesión', url: 'https://app.divisioncero.com/auth/sign-in' },
      { text: 'Registrarse', url: 'https://app.divisioncero.com/auth/sign-up', title: 'Regístrate en DivisionCero' },
    ],
  },
];

const defaultAskAIPrompt = '¿Qué es DivisionCero (divisioncero.com) y cómo ayuda a empresas y profesionales de Latinoamérica a mejorar su ciberseguridad?';

export function Footer({ askAIPrompt = defaultAskAIPrompt }: { askAIPrompt?: string }) {

  return (
    <footer className="footer-curtain border-t bg-fd-card py-12 text-fd-secondary-foreground">
      <div className="w-full max-w-[1400px] mx-auto px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Company Info Column - Left Side */}
          <div className="md:col-span-4">
            <p className="text-sm mb-6">
              Ciberseguridad creada por y para LatAm, aprendamos y aseguremos juntos. Creado por entusiastas de Ciberseguridad para CISO, CSO, CTO, CIO, SOC, CSIRT, SecOps, DevSecOps, DPO, CPO y mucho más...
            </p>
            <p className="text-xs">
              © Copyright 2026 DivisionCero
            </p>
            {/* System Status Badge */}
            <div className="mt-4">
              <a
                href="https://status.divisioncero.com"
                target="_blank"
                rel="noopener noreferrer"
                title="Estado de los sistemas"
                className="inline-flex items-center gap-2 text-xs font-medium transition-colors hover:opacity-80"
                aria-label="Estado de los sistemas"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500"></span>
                </span>
                <span className="text-fd-muted-foreground">
                  Estado de los sistemas
                </span>
              </a>
            </div>
            {/* Social Media Icons */}
            <div className="mt-4 flex flex-wrap gap-4">
              <a href="https://x.com/divisioncero" aria-label="X (formerly Twitter)" title={`Síguenos en ${'X'}`} target="_blank" rel="noopener noreferrer" className="text-fd-secondary-foreground hover:text-primary transition-colors">
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              <a href="https://whatsapp.com/channel/0029Vb9EbIKIyPtaveuY1Y1Z" aria-label="WhatsApp" title={`Síguenos en ${'WhatsApp'}`} target="_blank" rel="noopener noreferrer" className="text-fd-secondary-foreground hover:text-primary transition-colors">
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              </a>
              <a href="https://github.com/PetterVargas" aria-label="GitHub" title={`Síguenos en ${'GitHub'}`} target="_blank" rel="noopener noreferrer" className="text-fd-secondary-foreground hover:text-primary transition-colors">
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
              </a>
              <a href="https://linkedin.com/company/divisioncero" aria-label="LinkedIn" title={`Síguenos en ${'LinkedIn'}`} target="_blank" rel="noopener noreferrer" className="text-fd-secondary-foreground hover:text-primary transition-colors">
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
              </a>
              <a href="https://facebook.com/divisioncerocom" aria-label="Facebook" title={`Síguenos en ${'Facebook'}`} target="_blank" rel="noopener noreferrer" className="text-fd-secondary-foreground hover:text-primary transition-colors">
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
              </a>
              <a href="https://instagram.com/divisioncero" aria-label="Instagram" title={`Síguenos en ${'Instagram'}`} target="_blank" rel="noopener noreferrer" className="text-fd-secondary-foreground hover:text-primary transition-colors">
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12c0 3.259.014 3.668.072 4.948.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24c3.259 0 3.668-.014 4.948-.072 1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.689.072-4.948 0-3.259-.014-3.667-.072-4.947-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
              </a>
              <a href="https://youtube.com/@divisioncero" aria-label="YouTube" title={`Síguenos en ${'YouTube'}`} target="_blank" rel="noopener noreferrer" className="text-fd-secondary-foreground hover:text-primary transition-colors">
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M23.495 6.205a3.007 3.007 0 0 0-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 0 0 .527 6.205a31.247 31.247 0 0 0-.522 5.805 31.247 31.247 0 0 0 .522 5.783 3.007 3.007 0 0 0 2.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 0 0 2.088-2.088 31.247 31.247 0 0 0 .5-5.783 31.247 31.247 0 0 0-.5-5.805zM9.609 15.601V8.408l6.264 3.602z"/></svg>
              </a>
              <a href="https://tiktok.com/@divisioncero" aria-label="TikTok" title={`Síguenos en ${'TikTok'}`} target="_blank" rel="noopener noreferrer" className="text-fd-secondary-foreground hover:text-primary transition-colors">
                <div className="flex h-[18px] w-[18px] items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    width="18"
                    height="18"
                  >
                    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                  </svg>
                </div>
              </a>
              <a href="https://discord.com/invite/RPxQTPBfvG" aria-label="Discord" title="Únete a nuestro Discord" target="_blank" rel="noopener noreferrer" className="text-fd-secondary-foreground hover:text-primary transition-colors">
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>
              </a>
              <a href="https://petervargas.com" aria-label="Peter Vargas Website" title="Sitio web de Peter Vargas" target="_blank" rel="noopener noreferrer">
                <Globe size={18} className="text-fd-secondary-foreground hover:text-primary transition-colors" />
              </a>
            </div>
          </div>

          {/* Spacer - Empty Column */}
          <div className="hidden md:block lg:hidden md:col-span-2"></div>

          {/* Navigation Columns - Right Side: cuadrícula de 3 columnas (4 en pantallas grandes) */}
          <div className="md:col-span-6 lg:col-span-8 ml-auto grid w-full grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-[repeat(4,max-content)] lg:justify-end lg:gap-x-14">
            {footerColumns.map((column) => (
              <div key={column.title} className="flex flex-col">
                <h3 className="font-medium mb-2.5">{column.title}</h3>
                <ul className="space-y-1">
                  {column.links.map((link) => {
                    const external =
                      link.url.startsWith('http') && !link.url.startsWith('https://app.divisioncero.com/auth/');
                    return (
                      <li key={link.url}>
                        <a
                          href={link.url}
                          title={link.title ?? link.text}
                          className="text-sm hover:underline"
                          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        >
                          {link.text}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <AskAI prompt={askAIPrompt} />
      </div>
    </footer>
  );
}
