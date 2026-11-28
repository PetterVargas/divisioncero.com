/**
 * Análisis estático de una URL sospechosa, sin visitarla: estructura, dominio
 * real, caracteres engañosos (homógrafos), redirecciones escondidas en los
 * parámetros, acortadores y rastreadores.
 */
import { organizationalDomain } from '../../../../lib/herramientas/email-domain';
import { toUnicodeDomain } from '../../../../lib/herramientas/punycode';
import { refang } from '../../extractor-iocs/_lib/iocs';

export type Severity = 'ok' | 'info' | 'warning' | 'danger';

export interface UrlFinding {
  severity: Severity;
  title: string;
  detail: string;
}

export interface UrlParam {
  key: string;
  value: string;
  tracking: boolean;
  /** URL escondida en el valor (decodificada), si la hay. */
  embeddedUrl: string | null;
}

export interface UrlAnalysis {
  input: string;
  href: string;
  protocol: string;
  username: string;
  password: string;
  hostname: string;
  unicodeHostname: string;
  organizationalDomain: string;
  subdomain: string;
  tld: string;
  port: string;
  path: string;
  params: UrlParam[];
  fragment: string;
  isIp: boolean;
  cleanUrl: string;
  defangedUrl: string;
  findings: UrlFinding[];
  verdict: Severity;
}

const SHORTENERS = new Set([
  'bit.ly', 'bitly.com', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'cutt.ly', 'rebrand.ly',
  'shorturl.at', 'rb.gy', 't.ly', 's.id', 'tiny.cc', 'bl.ink', 'short.io', 'lnkd.in', 'shorte.st', 'adf.ly',
  'v.gd', 'qrco.de', 'u.to', 'clck.ru', 'urlz.fr', 'acortar.link', 'acortaurl.com', 'wa.link', 'linktr.ee',
]);

/** Extensiones con muchos registros abusivos o que se confunden con archivos. */
const RISKY_TLDS = new Set([
  'zip', 'mov', 'xyz', 'top', 'click', 'link', 'lol', 'icu', 'cyou', 'rest', 'monster', 'quest', 'sbs', 'cfd',
  'buzz', 'gq', 'ml', 'cf', 'tk', 'ga', 'work', 'support', 'live', 'shop', 'online', 'site', 'website', 'fun',
  'country', 'kim', 'cam', 'bond', 'beauty', 'hair', 'skin', 'makeup',
]);

/** Marcas que más se suplantan en Latinoamérica y España, con su dominio oficial. */
const BRANDS: Record<string, string[]> = {
  paypal: ['paypal.com'],
  apple: ['apple.com', 'icloud.com'],
  icloud: ['icloud.com', 'apple.com'],
  microsoft: ['microsoft.com', 'live.com', 'office.com', 'microsoftonline.com'],
  office365: ['office.com', 'microsoft.com', 'microsoftonline.com'],
  outlook: ['outlook.com', 'live.com', 'office.com'],
  google: ['google.com'],
  gmail: ['gmail.com', 'google.com'],
  amazon: ['amazon.com', 'amazon.es', 'amazon.com.mx'],
  netflix: ['netflix.com'],
  facebook: ['facebook.com', 'fb.com'],
  instagram: ['instagram.com'],
  whatsapp: ['whatsapp.com', 'whatsapp.net', 'wa.me'],
  mercadolibre: ['mercadolibre.com', 'mercadolibre.com.co', 'mercadolibre.com.mx', 'mercadolibre.com.ar'],
  mercadopago: ['mercadopago.com', 'mercadopago.com.co', 'mercadopago.com.mx', 'mercadopago.com.ar'],
  bancolombia: ['bancolombia.com'],
  davivienda: ['davivienda.com'],
  nequi: ['nequi.com.co'],
  daviplata: ['daviplata.com'],
  bbva: ['bbva.com', 'bbva.es', 'bbva.mx', 'bbva.com.co'],
  santander: ['santander.com', 'santander.es', 'santander.com.mx'],
  banamex: ['banamex.com'],
  banorte: ['banorte.com'],
  itau: ['itau.com', 'itau.com.br', 'itau.co'],
  dhl: ['dhl.com'],
  fedex: ['fedex.com'],
  correos: ['correos.es'],
  servientrega: ['servientrega.com'],
  dian: ['dian.gov.co'],
  sat: ['sat.gob.mx'],
  afip: ['afip.gob.ar'],
  binance: ['binance.com'],
  coinbase: ['coinbase.com'],
  linkedin: ['linkedin.com'],
  dropbox: ['dropbox.com'],
  docusign: ['docusign.com', 'docusign.net'],
  adobe: ['adobe.com'],
  steam: ['steampowered.com', 'steamcommunity.com'],
  roblox: ['roblox.com'],
};

const TRACKING_PARAMS = /^(utm_[a-z]+|fbclid|gclid|gclsrc|dclid|gbraid|wbraid|msclkid|mc_cid|mc_eid|_hsenc|_hsmi|igshid|yclid|twclid|ttclid|li_fat_id|mkt_tok|oly_anon_id|oly_enc_id|vero_id|_ga|_gl|spm|si|ref_src|s_cid)$/i;

const LOGIN_WORDS = /(login|log-in|signin|sign-in|verify|verif|secure|seguridad|account|cuenta|update|actualiza|confirm|banking|wallet|password|contrasena|desbloque|unlock|suspend|billing|factura|pago|payment)/i;

const RISKY_EXTENSIONS = /\.(exe|scr|msi|bat|cmd|ps1|vbs|js|jar|apk|hta|lnk|iso|img|zip|rar|7z|docm|xlsm)$/i;

const SCRIPT_RANGES: [RegExp, string][] = [
  [/[Ѐ-ӿ]/, 'cirílico'],
  [/[Ͱ-Ͽ]/, 'griego'],
  [/[԰-֏]/, 'armenio'],
  [/[֐-׿]/, 'hebreo'],
  [/[؀-ۿ]/, 'árabe'],
  [/[一-鿿぀-ヿ]/, 'CJK'],
];

function scriptsIn(label: string): string[] {
  const found = SCRIPT_RANGES.filter(([re]) => re.test(label)).map(([, name]) => name);
  if (/[a-z]/i.test(label)) found.push('latino');
  return found;
}

/** Decodifica `%xx` repetidamente (hasta 3 veces) para destapar URLs doblemente codificadas. */
export function deepDecode(value: string): string {
  let current = value;
  for (let i = 0; i < 3; i++) {
    try {
      const next = decodeURIComponent(current.replace(/\+/g, ' '));
      if (next === current) break;
      current = next;
    } catch {
      break;
    }
  }
  return current;
}

function tryBase64Url(value: string): string | null {
  if (value.length < 16 || !/^[A-Za-z0-9+/_-]+=*$/.test(value)) return null;
  try {
    const decoded = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
    return /^https?:\/\//i.test(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

function embeddedUrlIn(value: string): string | null {
  const decoded = deepDecode(value);
  const match = decoded.match(/(?:https?:)?\/\/[^\s"'<>]+/i);
  if (match && /^(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(match[0])) return match[0];
  return tryBase64Url(value);
}

/** Acepta URLs sin esquema y desactivadas (`hxxps://ejemplo[.]com`). */
export function parseUserUrl(input: string): URL {
  let text = refang(input.trim());
  if (!/^[a-z][a-z0-9+.-]*:/i.test(text)) text = `https://${text}`;
  return new URL(text);
}

export function analyzeUrl(input: string): UrlAnalysis {
  const raw = input.trim();
  if (/^\s*(javascript|data|vbscript):/i.test(raw)) {
    const scheme = raw.split(':')[0].toLowerCase();
    return {
      ...emptyAnalysis(raw),
      protocol: `${scheme}:`,
      findings: [
        {
          severity: 'danger',
          title: `Esquema "${scheme}:"`,
          detail: 'No es una dirección web: ejecuta código o incrusta contenido directamente. No la abras.',
        },
      ],
      verdict: 'danger',
    };
  }

  const url = parseUserUrl(raw);
  const hostname = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(hostname) || hostname.includes(':');
  const unicodeHostname = isIp ? hostname : toUnicodeDomain(hostname);
  const orgDomain = isIp ? hostname : organizationalDomain(hostname);
  const subdomain = isIp ? '' : hostname.slice(0, Math.max(0, hostname.length - orgDomain.length - 1));
  const tld = isIp ? '' : hostname.slice(hostname.lastIndexOf('.') + 1);
  const findings: UrlFinding[] = [];

  const params: UrlParam[] = [...url.searchParams.entries()].map(([key, value]) => ({
    key,
    value,
    tracking: TRACKING_PARAMS.test(key),
    embeddedUrl: embeddedUrlIn(value),
  }));

  if (url.protocol === 'http:') {
    findings.push({
      severity: 'warning',
      title: 'Sin cifrado (HTTP)',
      detail: 'La conexión no está cifrada: lo que escribas en esa página (contraseñas, tarjetas) puede ser interceptado.',
    });
  } else if (url.protocol !== 'https:') {
    findings.push({ severity: 'info', title: `Protocolo ${url.protocol}`, detail: 'No es una página web normal (HTTP/HTTPS).' });
  }

  if (url.username || url.password) {
    findings.push({
      severity: 'danger',
      title: 'Texto antes de "@" en la dirección',
      detail: `Todo lo que va antes de "@" se ignora: la URL parece de "${decodeURIComponent(url.username)}" pero en realidad lleva a ${hostname}. Es un truco clásico de phishing.`,
    });
  }

  if (isIp) {
    const rawHost = raw.replace(/^[a-z]+:\/\//i, '').split(/[/?#]/)[0].split('@').pop() ?? '';
    const obfuscated = !rawHost.includes(hostname) && !rawHost.toLowerCase().includes(`[${hostname}]`);
    findings.push({
      severity: obfuscated ? 'danger' : 'warning',
      title: obfuscated ? 'IP escrita de forma ofuscada' : 'Usa una IP en lugar de un dominio',
      detail: obfuscated
        ? `"${rawHost}" es la IP ${hostname} escrita en decimal, hexadecimal u octal para que no se reconozca.`
        : 'Los sitios legítimos casi nunca enlazan a una IP directamente; es frecuente en malware y phishing.',
    });
  }

  if (!isIp && unicodeHostname !== hostname) {
    const mixed = unicodeHostname.split('.').some((label) => scriptsIn(label).length > 1);
    const nonLatin = unicodeHostname.split('.').flatMap(scriptsIn).filter((s) => s !== 'latino');
    findings.push({
      severity: mixed || nonLatin.includes('cirílico') || nonLatin.includes('griego') ? 'danger' : 'warning',
      title: mixed ? 'Mezcla de alfabetos (homógrafo)' : 'Dominio con caracteres internacionales',
      detail: `Se muestra como "${unicodeHostname}" pero su nombre real es "${hostname}".${
        mixed ? ' Combina letras de distintos alfabetos que se ven iguales: es una técnica para imitar dominios conocidos.' : ''
      }`,
    });
  }

  if (!isIp) {
    // Marca como palabra completa ("dhl-envios") o, si es larga, dentro de otra ("bancolombiaseguro"):
    // así "sat" no coincide con "satelite" ni "apple" con "pineapple".
    const tokens = hostname.split(/[.-]/);
    for (const [brand, officials] of Object.entries(BRANDS)) {
      if (!tokens.some((t) => t === brand || (brand.length >= 6 && t.includes(brand)))) continue;
      const official = officials.some((o) => orgDomain === o || orgDomain === organizationalDomain(o));
      if (!official) {
        findings.push({
          severity: 'danger',
          title: `Menciona "${brand}" pero no es su dominio`,
          detail: `El dominio real es ${orgDomain}, no ${officials[0]}. Poner el nombre de una marca en un subdominio o en otro dominio es la forma más común de suplantarla.`,
        });
        break;
      }
    }

    if (SHORTENERS.has(hostname) || SHORTENERS.has(orgDomain)) {
      findings.push({
        severity: 'warning',
        title: 'Enlace acortado',
        detail: 'Un acortador oculta el destino real. Ábrelo primero en un servicio de análisis (por ejemplo urlscan.io) o pide el enlace completo.',
      });
    }
    if (RISKY_TLDS.has(tld)) {
      findings.push({
        severity: 'warning',
        title: `Extensión .${tld}`,
        detail:
          tld === 'zip' || tld === 'mov'
            ? `".${tld}" es una extensión de dominio que se confunde con un nombre de archivo.`
            : `La extensión .${tld} es barata y aparece con frecuencia en campañas de phishing y spam.`,
      });
    }
    const labels = subdomain ? subdomain.split('.').length : 0;
    if (labels >= 3) {
      findings.push({
        severity: 'warning',
        title: 'Demasiados subdominios',
        detail: `Tiene ${labels} niveles de subdominio (${subdomain}). Se usan para que el inicio de la dirección parezca otro sitio.`,
      });
    }
    if ((orgDomain.match(/-/g) ?? []).length >= 2) {
      findings.push({
        severity: 'info',
        title: 'Dominio con varios guiones',
        detail: `"${orgDomain}" combina palabras con guiones, algo típico de dominios creados para una campaña.`,
      });
    }
  }

  if (url.port && !['80', '443'].includes(url.port)) {
    findings.push({ severity: 'warning', title: `Puerto ${url.port}`, detail: 'Usa un puerto no estándar, poco habitual en sitios legítimos.' });
  }

  const redirects = params.filter((p) => p.embeddedUrl);
  for (const param of redirects) {
    findings.push({
      severity: 'warning',
      title: `Redirección escondida en "${param.key}"`,
      detail: `El parámetro lleva a ${param.embeddedUrl}. Un sitio legítimo puede usarse para rebotar hacia uno malicioso (redirección abierta).`,
    });
  }

  const tracking = params.filter((p) => p.tracking);
  if (tracking.length) {
    findings.push({
      severity: 'info',
      title: `${tracking.length} parámetro${tracking.length > 1 ? 's' : ''} de rastreo`,
      detail: `${tracking.map((p) => p.key).join(', ')} sirven para medir campañas y seguirte. Puedes compartir la versión limpia.`,
    });
  }

  const decodedPath = deepDecode(url.pathname);
  if (RISKY_EXTENSIONS.test(decodedPath)) {
    findings.push({
      severity: 'warning',
      title: 'Descarga un archivo ejecutable o comprimido',
      detail: `La ruta termina en "${decodedPath.split('/').pop()}". No lo abras si no lo esperabas.`,
    });
  }
  if (LOGIN_WORDS.test(decodedPath + subdomain) && findings.some((f) => f.severity !== 'info')) {
    findings.push({
      severity: 'info',
      title: 'Palabras de inicio de sesión o pago',
      detail: 'La dirección habla de verificar, ingresar o pagar. Junto con las otras alertas, es el patrón de una página de robo de credenciales.',
    });
  }
  if ((raw.match(/%[0-9a-f]{2}/gi) ?? []).length > 10 || /%25[0-9a-f]{2}/i.test(raw)) {
    findings.push({ severity: 'info', title: 'Muy codificada', detail: 'Tiene muchos caracteres codificados (%xx), a veces para esconder su contenido.' });
  }
  if (raw.length > 200) {
    findings.push({ severity: 'info', title: 'URL muy larga', detail: `Mide ${raw.length} caracteres; las URLs largas ocultan el dominio real en pantallas pequeñas.` });
  }

  if (!findings.some((f) => f.severity === 'danger' || f.severity === 'warning')) {
    findings.unshift({
      severity: 'ok',
      title: 'Sin señales de engaño en la dirección',
      detail: 'La URL no muestra trucos conocidos. Eso no garantiza que el sitio sea seguro: revisa también su reputación.',
    });
  }

  const clean = new URL(url.href);
  for (const p of tracking) clean.searchParams.delete(p.key);

  const order: Severity[] = ['ok', 'info', 'warning', 'danger'];
  const verdict = findings.reduce<Severity>((w, f) => (order.indexOf(f.severity) > order.indexOf(w) ? f.severity : w), 'ok');

  return {
    input: raw,
    href: url.href,
    protocol: url.protocol,
    username: decodeURIComponent(url.username),
    password: url.password ? '••••' : '',
    hostname,
    unicodeHostname,
    organizationalDomain: orgDomain,
    subdomain,
    tld,
    port: url.port,
    path: decodedPath,
    params,
    fragment: deepDecode(url.hash.slice(1)),
    isIp,
    cleanUrl: clean.href,
    defangedUrl: url.href.replace(/^http/i, 'hxxp').replace(/\./g, '[.]'),
    findings,
    verdict,
  };
}

function emptyAnalysis(input: string): UrlAnalysis {
  return {
    input,
    href: input,
    protocol: '',
    username: '',
    password: '',
    hostname: '',
    unicodeHostname: '',
    organizationalDomain: '',
    subdomain: '',
    tld: '',
    port: '',
    path: '',
    params: [],
    fragment: '',
    isIp: false,
    cleanUrl: input,
    defangedUrl: input,
    findings: [],
    verdict: 'ok',
  };
}

export interface DomainAge {
  registered: Date | null;
  days: number | null;
  registrar: string | null;
}

/** Fecha de registro del dominio con RDAP (rdap.org redirige al registro de cada extensión y permite CORS). */
export async function fetchDomainAge(domain: string, signal?: AbortSignal): Promise<DomainAge> {
  const tld = domain.slice(domain.lastIndexOf('.') + 1);
  const url = tld === 'co' ? `https://rdap.registry.co/co/domain/${domain}` : `https://rdap.org/domain/${domain}`;
  const response = await fetch(url, { headers: { Accept: 'application/rdap+json, application/json' }, signal });
  if (!response.ok) throw new Error(response.status === 404 ? 'El registro no tiene datos de este dominio.' : `RDAP respondió ${response.status}`);
  const data: {
    events?: { eventAction: string; eventDate: string }[];
    entities?: { roles?: string[]; vcardArray?: [string, [string, unknown, string, unknown][]] }[];
  } = await response.json();
  const event = data.events?.find((e) => e.eventAction === 'registration');
  const registered = event ? new Date(event.eventDate) : null;
  const registrarEntity = data.entities?.find((e) => e.roles?.includes('registrar'));
  const fn = registrarEntity?.vcardArray?.[1]?.find((p) => p[0] === 'fn');
  return {
    registered,
    days: registered ? Math.floor((Date.now() - registered.getTime()) / 86400000) : null,
    registrar: typeof fn?.[3] === 'string' ? fn[3] : null,
  };
}

export const SAMPLE_URLS = [
  'https://bancolombia.com.seguridad-verificacion.xyz/login/actualizar?usuario=ana&utm_source=sms',
  'http://paypal.com@203.0.113.50/cuenta/verificar',
  'https://www.xn--pple-43d.com/id/signin',
  'https://www.google.com/url?q=https%3A%2F%2Fpremios-ejemplo.top%2Freclamar&sa=D',
  'https://bit.ly/3xEjemplo',
];
