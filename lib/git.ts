import { execFileSync } from 'node:child_process';

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: process.cwd(), encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

/**
 * Cloudflare clona el repo superficialmente (solo el último commit): ahí `git log`
 * le da a cada archivo la fecha de HEAD y el sitemap reportaría que todas las URLs
 * cambiaron en el mismo segundo, con lo que Google deja de confiar en `lastmod`.
 * El build trae la historia completa una sola vez (`pnpm git:unshallow`, antes de
 * `next build`, para no lanzar un fetch por cada proceso de Next); si aun así el
 * clon sigue superficial, no se da fecha.
 */
let fullHistory: boolean | undefined;
function hasFullHistory(): boolean {
  if (fullHistory !== undefined) return fullHistory;
  try {
    fullHistory = git(['rev-parse', '--is-shallow-repository']) !== 'true';
  } catch {
    fullHistory = false;
  }
  return fullHistory;
}

/**
 * Fecha del último commit que tocó la ruta (para `lastmod` y `dateModified`).
 * Si git o su historia no están disponibles devuelve `undefined`.
 */
export function getGitLastModified(path: string): Date | undefined {
  if (!hasFullHistory()) return undefined;
  try {
    const output = git(['log', '-1', '--format=%cI', '--', path]);
    return output ? new Date(output) : undefined;
  } catch {
    return undefined;
  }
}
