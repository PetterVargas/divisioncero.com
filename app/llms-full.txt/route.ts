import { blog, ciberseguridadEmpresarialSource, selfHostingSource, getLLMText } from '@/lib/source';
import { baseUrl } from '@/lib/shared';
import { textResponse } from '@/lib/llms';

export const revalidate = false;

// Texto completo de las páginas propias de divisioncero.com (blog y documentación
// indexable). /docs/cyberacademy no va: es `noindex` y duplica lo que está en
// /cyberacademy, que junto con Kudo tiene su propio llms-full.txt.
export async function GET() {
  const posts = [...blog.getPages()].sort(
    (a, b) => new Date(b.data.date).getTime() - new Date(a.data.date).getTime(),
  );
  const pages = [...posts, ...ciberseguridadEmpresarialSource.getPages(), ...selfHostingSource.getPages()];
  const scanned = await Promise.all(pages.map(getLLMText));

  const header = `# DivisionCero — contenido completo

> Texto completo en Markdown del blog y la documentación de DivisionCero (${baseUrl}). Índice: ${baseUrl}/llms.txt

Kudo Framework y CyberAcademy publican su texto completo aparte:

- Kudo Framework: ${baseUrl}/kudo/llms-full.txt
- CyberAcademy: ${baseUrl}/cyberacademy/llms-full.txt
`;

  return textResponse([header, ...scanned].join('\n\n'));
}
