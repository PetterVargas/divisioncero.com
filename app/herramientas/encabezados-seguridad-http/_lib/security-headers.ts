/**
 * Revisión de los encabezados de seguridad HTTP de un sitio (HSTS, CSP,
 * X-Frame-Options, cookies…). La función `functions/herramientas/api/encabezados-http`
 * obtiene los encabezados; el análisis es puro y corre en el navegador.
 */

export type Status = 'ok' | 'warning' | 'danger' | 'info';

export interface RedirectHop {
  url: string;
  status: number;
  location: string | null;
}

export interface HeadersResponse {
  requestedUrl: string;
  finalUrl: string;
  status: number;
  redirects: RedirectHop[];
  headers: [string, string][];
  setCookies: string[];
  fetchedAt: string;
}

export interface HeaderCheck {
  id: string;
  title: string;
  status: Status;
  summary: string;
  value: string | null;
  notes: string[];
  points: number;
  maxPoints: number;
}

export interface HeadersReport {
  checks: HeaderCheck[];
  leaks: { header: string; value: string }[];
  score: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
}

// ---------- Validación de la URL (compartida con la Pages Function) ----------

const BLOCKED_HOSTS = /(^|\.)(localhost|local|internal|intranet|lan|home|corp|localdomain)$/i;

function isPrivateIpv4(host: string): boolean {
  const parts = host.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return false;
  const [a, b] = parts;
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

/**
 * Normaliza y valida la URL que se va a consultar: solo http/https, puertos
 * estándar y hosts públicos, para que el servicio no sirva de puente hacia
 * redes internas.
 */
export function validateTargetUrl(input: string): { url: URL } | { error: string } {
  let text = input.trim();
  if (!text) return { error: 'Escribe la dirección de un sitio web.' };
  if (text.length > 2048) return { error: 'La URL es demasiado larga.' };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = `https://${text}`;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { error: 'La URL no es válida.' };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return { error: 'Solo se pueden revisar sitios http:// o https://.' };
  if (url.username || url.password) return { error: 'La URL no puede incluir usuario ni contraseña.' };
  if (url.port && url.port !== '80' && url.port !== '443') return { error: 'Solo se admiten los puertos estándar 80 y 443.' };
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (host.includes(':')) return { error: 'Usa un nombre de dominio en lugar de una IPv6.' };
  if (isPrivateIpv4(host)) return { error: 'No se pueden revisar direcciones IP privadas o reservadas.' };
  if (/^\d+$/.test(host) || /^0x/i.test(host)) return { error: 'La dirección del host no es válida.' };
  if (BLOCKED_HOSTS.test(host) || !host.includes('.')) return { error: 'Escribe un dominio público, como ejemplo.com.' };
  return { url };
}

// ---------- Análisis ----------

function getHeader(headers: [string, string][], name: string): string | null {
  const values = headers.filter(([k]) => k.toLowerCase() === name).map(([, v]) => v);
  return values.length ? values.join(', ') : null;
}

export function parseCsp(csp: string): Map<string, string[]> {
  const directives = new Map<string, string[]>();
  for (const part of csp.split(';')) {
    const [name, ...values] = part.trim().split(/\s+/);
    if (name && !directives.has(name.toLowerCase())) directives.set(name.toLowerCase(), values);
  }
  return directives;
}

function analyzeCsp(csp: string | null, reportOnly: string | null): HeaderCheck {
  const base = { id: 'csp', title: 'Content-Security-Policy', maxPoints: 25 };
  if (!csp) {
    return {
      ...base,
      status: 'danger',
      summary: reportOnly
        ? 'Solo tiene la política en modo de prueba (Report-Only): informa, pero no bloquea nada.'
        : 'No tiene política de seguridad de contenido: si hay una inyección de código (XSS), el navegador ejecutará cualquier script.',
      value: reportOnly,
      notes: [],
      points: reportOnly ? 5 : 0,
    };
  }
  const d = parseCsp(csp);
  const notes: string[] = [];
  const scripts = d.get('script-src') ?? d.get('default-src');
  let points = 25;
  if (!scripts) {
    notes.push('No define script-src ni default-src: no restringe de dónde se cargan scripts.');
    points -= 12;
  } else {
    const hasNonceOrHash = scripts.some((s) => /^'(nonce-|sha(256|384|512)-)/.test(s));
    if (scripts.includes("'unsafe-inline'") && !hasNonceOrHash && !scripts.includes("'strict-dynamic'")) {
      notes.push("Permite 'unsafe-inline' en scripts: anula buena parte de la protección contra XSS. Usa nonces o hashes.");
      points -= 10;
    }
    if (scripts.includes("'unsafe-eval'")) {
      notes.push("Permite 'unsafe-eval': deja ejecutar código generado como texto (eval).");
      points -= 4;
    }
    if (scripts.some((s) => s === '*' || s === 'https:' || s === 'http:' || s === 'data:')) {
      notes.push('Permite scripts desde cualquier origen (*, https: o data:).');
      points -= 8;
    }
  }
  if (!d.has('object-src') && !(d.get('default-src') ?? []).includes("'none'")) {
    notes.push("Falta object-src 'none' (bloquea plugins como Flash o applets).");
    points -= 2;
  }
  if (!d.has('base-uri')) {
    notes.push("Falta base-uri: un atacante podría cambiar la URL base de los recursos relativos.");
    points -= 1;
  }
  if (!d.has('frame-ancestors')) notes.push('No define frame-ancestors (la protección contra clickjacking queda en X-Frame-Options).');
  points = Math.max(0, points);
  return {
    ...base,
    status: points >= 20 ? 'ok' : points >= 10 ? 'warning' : 'danger',
    summary: points >= 20 ? 'Tiene una política de contenido que limita qué scripts y recursos se cargan.' : 'Tiene política de contenido, pero con permisos que la debilitan.',
    value: csp,
    notes,
    points,
  };
}

function analyzeCookie(raw: string): { name: string; issues: string[] } {
  const [pair, ...attrs] = raw.split(';').map((s) => s.trim());
  const name = pair.split('=')[0];
  const lower = attrs.map((a) => a.toLowerCase());
  const issues: string[] = [];
  if (!lower.includes('secure')) issues.push('sin Secure');
  if (!lower.includes('httponly')) issues.push('sin HttpOnly');
  const sameSite = lower.find((a) => a.startsWith('samesite='));
  if (!sameSite) issues.push('sin SameSite');
  else if (sameSite === 'samesite=none' && !lower.includes('secure')) issues.push('SameSite=None sin Secure');
  return { name, issues };
}

const LEAK_HEADERS = ['server', 'x-powered-by', 'x-aspnet-version', 'x-aspnetmvc-version', 'x-generator', 'x-drupal-cache', 'x-runtime', 'via'];

export function analyzeHeaders(response: HeadersResponse): HeadersReport {
  const h = (name: string) => getHeader(response.headers, name);
  const https = response.finalUrl.startsWith('https://');
  const checks: HeaderCheck[] = [];

  const upgraded = response.requestedUrl.startsWith('http://') && https;
  checks.push({
    id: 'https',
    title: 'HTTPS',
    status: https ? 'ok' : 'danger',
    summary: https
      ? upgraded
        ? 'Redirige de HTTP a HTTPS: la conexión queda cifrada.'
        : 'El sitio se sirve por HTTPS: la conexión está cifrada.'
      : 'El sitio responde sin cifrado (HTTP): todo lo que se envía puede interceptarse.',
    value: response.finalUrl,
    notes: [],
    points: https ? 10 : 0,
    maxPoints: 10,
  });

  const hsts = h('strict-transport-security');
  const maxAge = Number(hsts?.match(/max-age=(\d+)/i)?.[1] ?? 0);
  const hstsNotes: string[] = [];
  if (hsts && !/includesubdomains/i.test(hsts)) hstsNotes.push('No incluye includeSubDomains: los subdominios pueden cargarse sin HTTPS.');
  if (hsts && /preload/i.test(hsts)) hstsNotes.push('Pide estar en la lista de precarga HSTS de los navegadores.');
  checks.push({
    id: 'hsts',
    title: 'Strict-Transport-Security (HSTS)',
    status: !hsts ? 'danger' : maxAge >= 15552000 ? 'ok' : 'warning',
    summary: !hsts
      ? 'No obliga al navegador a usar siempre HTTPS: un atacante en la red puede forzar la primera visita por HTTP.'
      : maxAge >= 15552000
        ? `Obliga a usar HTTPS durante ${Math.round(maxAge / 86400)} días.`
        : `Obliga a usar HTTPS solo ${Math.round(maxAge / 86400)} días; se recomiendan al menos 180 (max-age=15552000).`,
    value: hsts,
    notes: !https && hsts ? ['HSTS no tiene efecto en respuestas HTTP.', ...hstsNotes] : hstsNotes,
    points: !hsts || !https ? 0 : maxAge >= 15552000 ? 20 : 10,
    maxPoints: 20,
  });

  const csp = h('content-security-policy');
  const cspCheck = analyzeCsp(csp, h('content-security-policy-report-only'));
  checks.push(cspCheck);

  const xfo = h('x-frame-options');
  const frameAncestors = csp ? parseCsp(csp).get('frame-ancestors') : undefined;
  const framed = Boolean(frameAncestors?.length) || /^(deny|sameorigin)$/i.test(xfo?.trim() ?? '');
  checks.push({
    id: 'frame',
    title: 'Protección contra clickjacking',
    status: framed ? 'ok' : 'warning',
    summary: framed
      ? `Impide que otros sitios lo incrusten en un marco (${frameAncestors?.length ? `frame-ancestors ${frameAncestors.join(' ')}` : `X-Frame-Options: ${xfo}`}).`
      : 'Otros sitios pueden incrustarlo en un marco invisible y engañar al usuario para que haga clic (clickjacking).',
    value: xfo,
    notes: xfo && /allow-from/i.test(xfo) ? ['ALLOW-FROM ya no lo soportan los navegadores; usa frame-ancestors en la CSP.'] : [],
    points: framed ? 10 : 0,
    maxPoints: 10,
  });

  const xcto = h('x-content-type-options');
  const nosniff = /nosniff/i.test(xcto ?? '');
  checks.push({
    id: 'nosniff',
    title: 'X-Content-Type-Options',
    status: nosniff ? 'ok' : 'warning',
    summary: nosniff
      ? 'Impide que el navegador "adivine" el tipo de los archivos (nosniff).'
      : 'Falta "nosniff": el navegador podría interpretar un archivo subido como script.',
    value: xcto,
    notes: [],
    points: nosniff ? 10 : 0,
    maxPoints: 10,
  });

  const referrer = h('referrer-policy');
  const weakReferrer = /unsafe-url|no-referrer-when-downgrade/i.test(referrer ?? '');
  checks.push({
    id: 'referrer',
    title: 'Referrer-Policy',
    status: referrer && !weakReferrer ? 'ok' : 'warning',
    summary: !referrer
      ? 'No define qué parte de la URL se envía a otros sitios. Los navegadores aplican strict-origin-when-cross-origin por defecto.'
      : weakReferrer
        ? `"${referrer}" envía la URL completa (con parámetros) a otros sitios.`
        : `Limita la información de origen que se comparte (${referrer}).`,
    value: referrer,
    notes: [],
    points: referrer && !weakReferrer ? 10 : referrer ? 3 : 5,
    maxPoints: 10,
  });

  const permissions = h('permissions-policy');
  checks.push({
    id: 'permissions',
    title: 'Permissions-Policy',
    status: permissions ? 'ok' : 'info',
    summary: permissions
      ? 'Restringe funciones del navegador (cámara, micrófono, ubicación…).'
      : 'No restringe el acceso a funciones del navegador como cámara, micrófono o ubicación.',
    value: permissions,
    notes: [],
    points: permissions ? 5 : 0,
    maxPoints: 5,
  });

  const coop = h('cross-origin-opener-policy');
  checks.push({
    id: 'coop',
    title: 'Cross-Origin-Opener-Policy',
    status: coop ? 'ok' : 'info',
    summary: coop
      ? `Aísla la ventana de otras pestañas de distinto origen (${coop}).`
      : 'No aísla su ventana de páginas de otros orígenes que la abran (ataques tipo XS-Leaks).',
    value: coop,
    notes: [],
    points: coop && !/unsafe-none/i.test(coop) ? 5 : 0,
    maxPoints: 5,
  });

  const cookies = response.setCookies.map(analyzeCookie);
  const badCookies = cookies.filter((c) => c.issues.length);
  checks.push({
    id: 'cookies',
    title: 'Cookies',
    status: cookies.length === 0 ? 'info' : badCookies.length === 0 ? 'ok' : 'warning',
    summary:
      cookies.length === 0
        ? 'La página no crea cookies en esta respuesta.'
        : badCookies.length === 0
          ? `Las ${cookies.length} cookies tienen Secure, HttpOnly y SameSite.`
          : `${badCookies.length} de ${cookies.length} cookies no tienen todos los atributos de seguridad.`,
    value: null,
    notes: badCookies.map((c) => `${c.name}: ${c.issues.join(', ')}.`),
    points: cookies.length === 0 || badCookies.length === 0 ? 5 : badCookies.length < cookies.length ? 2 : 0,
    maxPoints: 5,
  });

  const xxss = h('x-xss-protection');
  if (xxss && !/^0/.test(xxss.trim())) {
    checks.push({
      id: 'xxss',
      title: 'X-XSS-Protection',
      status: 'info',
      summary: 'Es un encabezado obsoleto: los navegadores actuales lo ignoran y en algunos antiguos introducía fallos. Se recomienda "0" o quitarlo y usar CSP.',
      value: xxss,
      notes: [],
      points: 0,
      maxPoints: 0,
    });
  }

  const acao = h('access-control-allow-origin');
  if (acao?.trim() === '*' && /true/i.test(h('access-control-allow-credentials') ?? '')) {
    checks.push({
      id: 'cors',
      title: 'CORS',
      status: 'danger',
      summary: 'Permite cualquier origen con credenciales: otro sitio podría leer datos del usuario autenticado.',
      value: acao,
      notes: [],
      points: 0,
      maxPoints: 0,
    });
  }

  const leaks = LEAK_HEADERS.flatMap((name) => {
    const value = h(name);
    // "Server: cloudflare" o "nginx" a secas no revela versión; se reportan solo si tienen números.
    if (!value || (name === 'server' && !/\d/.test(value))) return [];
    return [{ header: name, value }];
  });

  const max = checks.reduce((s, c) => s + c.maxPoints, 0);
  const earned = checks.reduce((s, c) => s + c.points, 0);
  const score = Math.round((earned / max) * 100);
  const grade = score >= 95 ? 'A+' : score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F';
  return { checks, leaks, score, grade };
}
