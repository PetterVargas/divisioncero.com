/**
 * Utilidades de dominios y direcciones de correo compartidas por las herramientas
 * de correo (analizador de encabezados, seguridad del correo del dominio).
 */

/**
 * Sufijos de segundo nivel frecuentes (sobre todo de Latinoamérica y España) para
 * aproximar el dominio organizacional sin cargar la Public Suffix List completa.
 */
const SECOND_LEVEL_SUFFIXES = new Set([
  'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'net.au', 'org.au', 'co.nz', 'co.jp', 'co.kr', 'co.in',
  'com.mx', 'org.mx', 'gob.mx', 'edu.mx', 'net.mx',
  'com.co', 'org.co', 'gov.co', 'edu.co', 'net.co',
  'com.ar', 'org.ar', 'gob.ar', 'edu.ar', 'net.ar',
  'com.br', 'org.br', 'gov.br', 'net.br',
  'com.pe', 'org.pe', 'gob.pe', 'edu.pe',
  'com.ec', 'org.ec', 'gob.ec', 'edu.ec',
  'com.ve', 'org.ve', 'gob.ve',
  'com.uy', 'org.uy', 'gub.uy',
  'com.py', 'org.py', 'gov.py',
  'com.bo', 'org.bo', 'gob.bo',
  'com.gt', 'org.gt', 'gob.gt',
  'com.sv', 'org.sv', 'gob.sv',
  'com.hn', 'org.hn', 'gob.hn',
  'com.ni', 'org.ni', 'gob.ni',
  'co.cr', 'or.cr', 'go.cr',
  'com.pa', 'org.pa', 'gob.pa',
  'com.do', 'org.do', 'gob.do',
  'com.cu', 'com.pr',
  'com.es', 'org.es', 'gob.es', 'nom.es',
]);

/** Dominio en minúsculas y sin punto final. */
export function normalizeDomain(domain: string): string {
  return domain.trim().toLowerCase().replace(/\.$/, '');
}

/**
 * Dominio organizacional aproximado (el que se compra al registrador):
 * `mail.ventas.ejemplo.com.co` → `ejemplo.com.co`.
 */
export function organizationalDomain(domain: string): string {
  const labels = normalizeDomain(domain).split('.').filter(Boolean);
  if (labels.length <= 2) return labels.join('.');
  const lastTwo = labels.slice(-2).join('.');
  const take = SECOND_LEVEL_SUFFIXES.has(lastTwo) ? 3 : 2;
  return labels.slice(-take).join('.');
}

/** Alineación "relajada" de DMARC: ambos dominios comparten el dominio organizacional. */
export function domainsAligned(a: string, b: string): boolean {
  return organizationalDomain(a) === organizationalDomain(b);
}

/** Extrae la dirección de un valor tipo `"Nombre" <usuario@dominio>` o `usuario@dominio`. */
export function extractAddress(value: string): string | null {
  // La dirección real es el último `<...>`: el nombre visible puede contener otra entre comillas.
  const angles = [...value.matchAll(/<\s*([^<>\s]+@[^<>\s]+)\s*>/g)];
  if (angles.length) return angles[angles.length - 1][1].toLowerCase();
  const bare = value.match(/[A-Za-z0-9._%+'=-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  return bare ? bare[0].toLowerCase() : null;
}

export function addressDomain(address: string | null): string | null {
  if (!address) return null;
  const at = address.lastIndexOf('@');
  return at >= 0 ? normalizeDomain(address.slice(at + 1)) : null;
}

/** Nombre visible de un valor `"Nombre" <usuario@dominio>`, sin comillas. */
export function extractDisplayName(value: string): string | null {
  const idx = value.lastIndexOf('<');
  if (idx <= 0) return null;
  const name = value
    .slice(0, idx)
    .trim()
    .replace(/^"(.*)"$/, '$1')
    .trim();
  return name || null;
}

const DOMAIN_REGEX = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}[a-z0-9]$/i;

export function isValidDomain(domain: string): boolean {
  return DOMAIN_REGEX.test(normalizeDomain(domain));
}

/**
 * Convierte lo que pegue el usuario (URL, correo o dominio) en un dominio:
 * `https://www.ejemplo.com/ruta` → `www.ejemplo.com`, `ana@ejemplo.com` → `ejemplo.com`.
 */
export function domainFromInput(input: string): string {
  let value = input.trim();
  const at = value.lastIndexOf('@');
  if (at >= 0 && !value.includes('/')) value = value.slice(at + 1);
  value = value.replace(/^[a-z]+:\/\//i, '').split(/[/?#:]/)[0] ?? '';
  return normalizeDomain(value);
}
