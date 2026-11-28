/**
 * Extracción de indicadores de compromiso (IOCs) de un texto libre: URLs,
 * dominios, IPs, correos, hashes, CVEs, técnicas MITRE ATT&CK y nombres de
 * archivo. Primero "reactiva" (refang) los indicadores desactivados como
 * `hxxp://ejemplo[.]com` y después los busca con expresiones regulares.
 */
import { isPrivateOrReservedIp } from '../../whois-ip-y-dominio/_lib/whois';

export type IocType =
  | 'url'
  | 'dominio'
  | 'ipv4'
  | 'ipv6'
  | 'correo'
  | 'md5'
  | 'sha1'
  | 'sha256'
  | 'sha512'
  | 'cve'
  | 'mitre'
  | 'archivo';

export const IOC_TYPES: { type: IocType; label: string }[] = [
  { type: 'url', label: 'URLs' },
  { type: 'dominio', label: 'Dominios' },
  { type: 'ipv4', label: 'IPv4' },
  { type: 'ipv6', label: 'IPv6' },
  { type: 'correo', label: 'Correos' },
  { type: 'md5', label: 'MD5' },
  { type: 'sha1', label: 'SHA-1' },
  { type: 'sha256', label: 'SHA-256' },
  { type: 'sha512', label: 'SHA-512' },
  { type: 'cve', label: 'CVE' },
  { type: 'mitre', label: 'MITRE ATT&CK' },
  { type: 'archivo', label: 'Archivos' },
];

export interface Ioc {
  type: IocType;
  value: string;
  count: number;
  /** IP privada o reservada (no es un indicador externo). */
  private?: boolean;
}

/** Revierte las formas habituales de "defang": hxxp, [.], (dot), [@], [:]… */
export function refang(text: string): string {
  return text
    .replace(/\bh(?:xx|\*\*|XX)p(s?)(\[?:\]?)\/\//gi, (_, s: string) => `http${s}://`)
    .replace(/\bfxp:\/\//gi, 'ftp://')
    .replace(/\[:\/\/\]/g, '://')
    .replace(/\[:\]/g, ':')
    .replace(/\s?(?:\[|\(|\{)\s?(?:\.|dot|punto)\s?(?:\]|\)|\})\s?/gi, '.')
    .replace(/\s?(?:\[|\(|\{)\s?(?:@|at|arroba)\s?(?:\]|\)|\})\s?/gi, '@')
    .replace(/\\\./g, '.');
}

/** Desactiva un indicador para compartirlo sin que se convierta en un enlace clicable. */
export function defang(value: string, type: IocType): string {
  switch (type) {
    case 'url':
      return value.replace(/^http/i, 'hxxp').replace(/^ftp/i, 'fxp').replace(/\./g, '[.]');
    case 'dominio':
    case 'ipv4':
    case 'archivo':
      return value.replace(/\./g, '[.]');
    case 'ipv6':
      return value.replace(/:/g, '[:]');
    case 'correo':
      return value.replace('@', '[@]').replace(/\./g, '[.]');
    default:
      return value;
  }
}

/** Extensiones que suelen ser nombres de archivo y no dominios (`factura.exe`, `loader.ps1`). */
const FILE_EXTENSIONS = new Set([
  'exe', 'dll', 'sys', 'bat', 'cmd', 'ps1', 'psm1', 'vbs', 'vbe', 'js', 'jse', 'wsf', 'hta', 'jar', 'py', 'sh',
  'scr', 'cpl', 'msi', 'lnk', 'iso', 'img', 'vhd', 'doc', 'docx', 'docm', 'xls', 'xlsx', 'xlsm', 'ppt', 'pptx',
  'pptm', 'rtf', 'pdf', 'txt', 'log', 'csv', 'json', 'xml', 'yml', 'yaml', 'ini', 'cfg', 'conf', 'dat', 'bin',
  'tmp', 'bak', 'png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'html', 'htm', 'php', 'asp', 'aspx', 'jsp', 'zip',
  'rar', '7z', 'gz', 'tgz', 'tar', 'cab', 'apk', 'dmg', 'elf', 'so', 'ts', 'md', 'one', 'eml', 'msg',
]);

const URL_RE = /\b(?:https?|ftp):\/\/[^\s<>"'`()[\]{}]+/gi;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}\b/g;
const DOMAIN_RE = /\b(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z][A-Za-z0-9-]{0,22}[A-Za-z0-9]\b/g;
const IPV4_RE = /(?<![\d.])(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}(?![\d.])(?:\/(?:3[0-2]|[12]?\d)\b)?/g;
const IPV6_RE = /(?<![0-9A-Fa-f:])(?:[0-9A-Fa-f]{0,4}:){2,7}[0-9A-Fa-f]{0,4}(?![0-9A-Fa-f:])/g;
const HEX_RE = /(?<![0-9A-Fa-f])[0-9A-Fa-f]{32,128}(?![0-9A-Fa-f])/g;
const CVE_RE = /\bCVE-\d{4}-\d{4,7}\b/gi;
const MITRE_RE = /\b(?:T\d{4}(?:\.\d{3})?|TA\d{4})\b/g;
const FILE_RE = /\b[\w\-$~]+(?:\.[\w\-]+)*\.([A-Za-z0-9]{1,5})\b/g;

function isValidIpv6(candidate: string): boolean {
  const groups = candidate.split(':');
  // Sin "::" debe tener 8 grupos; así se descartan horas como 10:30:00.
  if (!candidate.includes('::') && groups.length !== 8) return false;
  if ((candidate.match(/::/g) ?? []).length > 1) return false;
  if (!/[0-9A-Fa-f]/.test(candidate)) return false;
  try {
    new URL(`http://[${candidate}]/`);
    return true;
  } catch {
    return false;
  }
}

function trimUrl(url: string): string {
  // Quita la puntuación de cierre de frase que la regex arrastra.
  return url.replace(/[.,;:!?]+$/, '');
}

export function extractIocs(input: string): Ioc[] {
  const text = refang(input);
  const found = new Map<string, Ioc>();
  const add = (type: IocType, value: string, extra?: Partial<Ioc>) => {
    const key = `${type}:${value.toLowerCase()}`;
    const existing = found.get(key);
    if (existing) existing.count++;
    else found.set(key, { type, value, count: 1, ...extra });
  };

  const urls = [...text.matchAll(URL_RE)].map((m) => trimUrl(m[0]));
  urls.forEach((u) => add('url', u));

  const emails = [...text.matchAll(EMAIL_RE)].map((m) => m[0]);
  emails.forEach((e) => add('correo', e.toLowerCase()));

  for (const match of text.matchAll(IPV4_RE)) {
    const ip = match[0];
    add('ipv4', ip, { private: isPrivateOrReservedIp(ip.split('/')[0]) });
  }
  for (const match of text.matchAll(IPV6_RE)) {
    const ip = match[0].toLowerCase();
    if (isValidIpv6(ip)) add('ipv6', ip, { private: isPrivateOrReservedIp(ip) });
  }

  for (const match of text.matchAll(HEX_RE)) {
    const hash = match[0].toLowerCase();
    const type = ({ 32: 'md5', 40: 'sha1', 64: 'sha256', 128: 'sha512' } as const)[hash.length as 32 | 40 | 64 | 128];
    if (type) add(type, hash);
  }

  for (const match of text.matchAll(CVE_RE)) add('cve', match[0].toUpperCase());
  for (const match of text.matchAll(MITRE_RE)) add('mitre', match[0]);

  // Dominios: los de las URLs y correos también cuentan, pero no los nombres de archivo.
  for (const match of text.matchAll(DOMAIN_RE)) {
    const domain = match[0].toLowerCase();
    const tld = domain.slice(domain.lastIndexOf('.') + 1);
    if (/^\d+$/.test(tld)) continue;
    if (FILE_EXTENSIONS.has(tld)) continue;
    add('dominio', domain);
  }

  for (const match of text.matchAll(FILE_RE)) {
    const ext = match[1].toLowerCase();
    if (!FILE_EXTENSIONS.has(ext)) continue;
    const start = match.index;
    // Ignora rutas de URLs (`https://x.com/a.php`) y dominios (`ejemplo.com`).
    const prev = text[start - 1];
    if (prev === '/' && urls.some((u) => u.includes(match[0]))) continue;
    add('archivo', match[0]);
  }

  const order = IOC_TYPES.map((t) => t.type);
  return [...found.values()].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || a.value.localeCompare(b.value));
}

export function toCsv(iocs: Ioc[], defanged: boolean): string {
  const escape = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows = iocs.map((i) =>
    [i.type, escape(defanged ? defang(i.value, i.type) : i.value), String(i.count), i.private ? 'si' : 'no'].join(','),
  );
  return ['tipo,valor,apariciones,privada', ...rows].join('\n');
}

export function toJson(iocs: Ioc[], defanged: boolean): string {
  return JSON.stringify(
    iocs.map((i) => ({ ...i, value: defanged ? defang(i.value, i.type) : i.value })),
    null,
    2,
  );
}

/** Enlace de consulta en un servicio externo (solo se abre si el usuario hace clic). */
export function lookupUrl(ioc: Ioc): string | null {
  const v = encodeURIComponent(ioc.value);
  switch (ioc.type) {
    case 'ipv4':
    case 'ipv6':
      return ioc.private ? null : `https://www.virustotal.com/gui/ip-address/${v}`;
    case 'dominio':
      return `https://www.virustotal.com/gui/domain/${v}`;
    case 'url':
      return `https://www.virustotal.com/gui/search/${encodeURIComponent(encodeURIComponent(ioc.value))}`;
    case 'md5':
    case 'sha1':
    case 'sha256':
    case 'sha512':
      return `https://www.virustotal.com/gui/file/${v}`;
    case 'cve':
      return `https://nvd.nist.gov/vuln/detail/${v}`;
    case 'mitre':
      return ioc.value.startsWith('TA')
        ? `https://attack.mitre.org/tactics/${v}/`
        : `https://attack.mitre.org/techniques/${ioc.value.replace('.', '/')}/`;
    default:
      return null;
  }
}

export const SAMPLE_REPORT = `Informe de incidente IR-2026-114
El 23/11/2026 a las 10:30:00 un usuario abrió el adjunto Factura_Noviembre.docm recibido de
facturacion[@]proveedor-pagos[.]top. La macro descargó hxxps://cdn-update[.]xyz/payload/loader.ps1
y ejecutó stage2.exe (SHA-256 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08).
MD5 del adjunto: 44d88612fea8a8f36de82e1278abb02f
Conexiones salientes a 203.0.113.77:443 y 198.51.100[.]12, y resolución de c2.malicioso-ejemplo(.)com.
El equipo tiene la IP interna 10.20.30.40 y la dirección IPv6 2001:db8:85a3::8a2e:370:7334.
Técnicas observadas: T1566.001 (phishing con adjunto), T1059.001 (PowerShell), táctica TA0011.
Vulnerabilidad explotada: CVE-2026-21345.`;
