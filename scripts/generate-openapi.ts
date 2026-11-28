// Genera las páginas MDX de la referencia de la API a partir de
// openapi/divisioncero-api.json. Se ejecuta con `pnpm openapi:generate`.
import { readFileSync, rmSync } from 'node:fs';
import { generateFiles } from 'fumadocs-openapi';
import { openapi } from '../lib/openapi';

const output = './content/ciberseguridad-empresarial/api';

// Las carpetas por tag se regeneran completas; index.mdx y meta.json se mantienen.
// Los tags salen del propio spec, así un recurso nuevo de la API no deja carpetas viejas.
const spec = JSON.parse(readFileSync('./openapi/divisioncero-api.json', 'utf8')) as {
  paths: Record<string, Record<string, { tags?: string[] }>>;
};
const tags = new Set(
  Object.values(spec.paths).flatMap((operations) => Object.values(operations).flatMap((op) => op.tags ?? [])),
);
for (const tag of tags) {
  rmSync(`${output}/${tag}`, { recursive: true, force: true });
}

await generateFiles({
  input: openapi,
  output,
  per: 'operation',
  groupBy: 'tag',
  includeDescription: true,
  // `risks.create` → `create`: un punto en la URL haría que el hosting
  // estático lo tome como extensión y no sirva el `.html` exportado.
  name(output) {
    if (output.type !== 'operation') return output.item.name;
    const { path, method } = output.item;
    const operationId = this.document.paths?.[path]?.[method]?.operationId ?? `${method}-${path}`;
    return operationId
      .split('.')
      .pop()!
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .toLowerCase();
  },
});
