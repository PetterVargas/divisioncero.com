/**
 * Decodificación y revisión de seguridad de JSON Web Tokens (RFC 7519) en el
 * navegador, con verificación opcional de la firma (HS*, RS*, PS*, ES*) usando
 * Web Crypto. El token nunca se envía a ningún servidor.
 */

export type Severity = 'ok' | 'info' | 'warning' | 'danger';

export interface JwtFinding {
  severity: Severity;
  title: string;
  detail: string;
}

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown> | null;
  /** Payload que no es JSON (p. ej. un JWS con contenido binario). */
  rawPayload: string;
  signature: string;
  parts: [string, string, string];
}

function binaryToBytes(binary: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  return binaryToBytes(atob(padded));
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeJsonPart(part: string, name: string): { json: Record<string, unknown> | null; text: string } {
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(base64UrlToBytes(part));
  } catch {
    throw new Error(`El ${name} no es Base64URL válido.`);
  }
  try {
    const json = JSON.parse(text);
    return { json: json && typeof json === 'object' && !Array.isArray(json) ? json : null, text };
  } catch {
    return { json: null, text };
  }
}

export function decodeJwt(token: string): DecodedJwt {
  const clean = token.trim().replace(/^Bearer\s+/i, '').replace(/\s+/g, '');
  const parts = clean.split('.');
  if (parts.length === 5) {
    throw new Error('Es un JWE (token cifrado, 5 partes): su contenido no se puede leer sin la clave de descifrado.');
  }
  if (parts.length !== 3) {
    throw new Error(`Un JWT tiene 3 partes separadas por puntos y este tiene ${parts.length}.`);
  }
  if (!/^[A-Za-z0-9_-]*$/.test(parts.join(''))) {
    throw new Error('El token contiene caracteres que no son Base64URL.');
  }
  const header = decodeJsonPart(parts[0], 'encabezado');
  if (!header.json) throw new Error('El encabezado del token no es un objeto JSON.');
  const payload = decodeJsonPart(parts[1], 'contenido (payload)');
  return {
    header: header.json,
    payload: payload.json,
    rawPayload: payload.text,
    signature: parts[2],
    parts: parts as [string, string, string],
  };
}

/** Explicación de los claims registrados y de los más comunes. */
export const CLAIM_DESCRIPTIONS: Record<string, string> = {
  iss: 'Emisor: quién generó el token',
  sub: 'Sujeto: a quién identifica (usuario o servicio)',
  aud: 'Audiencia: para qué servicio es válido',
  exp: 'Expira',
  nbf: 'No válido antes de',
  iat: 'Emitido',
  jti: 'Identificador único del token',
  azp: 'Cliente autorizado (OpenID Connect)',
  scope: 'Permisos concedidos',
  scp: 'Permisos concedidos',
  roles: 'Roles del usuario',
  email: 'Correo del usuario',
  email_verified: 'El correo está verificado',
  name: 'Nombre del usuario',
  nonce: 'Valor anti-repetición (OpenID Connect)',
  sid: 'Identificador de sesión',
  auth_time: 'Momento de la autenticación',
  amr: 'Métodos de autenticación usados',
  acr: 'Nivel de autenticación',
  tid: 'Inquilino (tenant)',
  client_id: 'Cliente OAuth',
};

export const HEADER_DESCRIPTIONS: Record<string, string> = {
  alg: 'Algoritmo de firma',
  typ: 'Tipo de token',
  kid: 'Identificador de la clave',
  cty: 'Tipo de contenido',
  jku: 'URL del conjunto de claves (JWKS)',
  jwk: 'Clave pública incrustada',
  x5u: 'URL del certificado',
  x5c: 'Cadena de certificados',
  crit: 'Extensiones críticas',
};

const TIME_CLAIMS = new Set(['exp', 'nbf', 'iat', 'auth_time']);

export function isTimeClaim(name: string, value: unknown): value is number {
  return TIME_CLAIMS.has(name) && typeof value === 'number' && Number.isFinite(value);
}

const SENSITIVE_KEYS = /^(password|passwd|pwd|contrasena|contraseña|clave|secret|client_secret|api_?key|private_?key|ssn|cedula|cvv|card(_?number)?|tarjeta)$/i;

/** "en 2 h", "hace 3 días". */
export function relativeTime(seconds: number, now: number): string {
  const diff = seconds - now;
  const abs = Math.abs(diff);
  const units: [number, string, string][] = [
    [86400 * 365, 'año', 'años'],
    [86400 * 30, 'mes', 'meses'],
    [86400, 'día', 'días'],
    [3600, 'h', 'h'],
    [60, 'min', 'min'],
  ];
  let text = `${abs} s`;
  for (const [size, one, many] of units) {
    if (abs >= size) {
      const n = Math.floor(abs / size);
      text = `${n} ${n === 1 ? one : many}`;
      break;
    }
  }
  return diff >= 0 ? `en ${text}` : `hace ${text}`;
}

export function analyzeJwt(decoded: DecodedJwt, now = Math.floor(Date.now() / 1000)): JwtFinding[] {
  const findings: JwtFinding[] = [];
  const alg = String(decoded.header.alg ?? '');
  const p = decoded.payload ?? {};

  if (!alg || alg.toLowerCase() === 'none') {
    findings.push({
      severity: 'danger',
      title: 'Token sin firma (alg: none)',
      detail: 'Cualquiera puede crear o modificar este token. Un servidor nunca debe aceptar alg "none".',
    });
  } else if (decoded.signature === '') {
    findings.push({ severity: 'danger', title: 'Firma vacía', detail: `Declara ${alg} pero no trae firma.` });
  } else if (/^HS/.test(alg)) {
    findings.push({
      severity: 'info',
      title: `Firma simétrica (${alg})`,
      detail: 'Se firma y verifica con el mismo secreto compartido. Debe ser largo y aleatorio (32 bytes o más): los secretos débiles se rompen offline.',
    });
  } else {
    findings.push({ severity: 'ok', title: `Firma asimétrica (${alg})`, detail: 'Se firma con una clave privada y se verifica con la pública.' });
  }

  if (typeof decoded.header.jku === 'string' || typeof decoded.header.x5u === 'string' || decoded.header.jwk) {
    findings.push({
      severity: 'warning',
      title: 'El token indica de dónde sacar la clave',
      detail: 'Usa jku, x5u o jwk. El servidor debe ignorarlos o aceptar solo orígenes de confianza; si no, un atacante puede firmar con su propia clave.',
    });
  }

  if (!decoded.payload) {
    findings.push({ severity: 'info', title: 'Contenido no JSON', detail: 'El payload no es un objeto JSON, así que no tiene claims estándar.' });
    return findings;
  }

  if (isTimeClaim('exp', p.exp)) {
    if (p.exp < now) {
      findings.push({ severity: 'warning', title: 'Token expirado', detail: `Expiró ${relativeTime(p.exp, now)}.` });
    } else {
      findings.push({ severity: 'ok', title: 'Token vigente', detail: `Expira ${relativeTime(p.exp, now)}.` });
    }
    const start = isTimeClaim('iat', p.iat) ? p.iat : isTimeClaim('nbf', p.nbf) ? p.nbf : null;
    if (start !== null && p.exp - start > 7 * 86400) {
      findings.push({
        severity: 'warning',
        title: 'Vida útil muy larga',
        detail: `Es válido por ${relativeTime(p.exp, start).replace('en ', '')}. Si lo roban, sirve todo ese tiempo: los tokens de acceso suelen durar minutos u horas.`,
      });
    }
  } else {
    findings.push({
      severity: 'warning',
      title: 'Sin fecha de expiración (exp)',
      detail: 'Si alguien roba el token, lo puede usar para siempre (salvo que el servidor lo revoque).',
    });
  }

  if (isTimeClaim('nbf', p.nbf) && p.nbf > now + 60) {
    findings.push({ severity: 'info', title: 'Aún no es válido', detail: `Será válido ${relativeTime(p.nbf, now)} (nbf).` });
  }
  if (isTimeClaim('iat', p.iat) && p.iat > now + 300) {
    findings.push({ severity: 'warning', title: 'Emitido en el futuro', detail: 'La fecha de emisión (iat) es posterior a la hora actual.' });
  }
  if (p.aud === undefined) {
    findings.push({
      severity: 'info',
      title: 'Sin audiencia (aud)',
      detail: 'No indica para qué servicio es; otro servicio que confíe en el mismo emisor podría aceptarlo.',
    });
  }

  const sensitive = Object.keys(p).filter((k) => SENSITIVE_KEYS.test(k));
  if (sensitive.length > 0) {
    findings.push({
      severity: 'danger',
      title: 'Datos sensibles en el contenido',
      detail: `Contiene ${sensitive.map((k) => `"${k}"`).join(', ')}. El payload de un JWT firmado no está cifrado: cualquiera que tenga el token lo puede leer.`,
    });
  }

  return findings;
}

const ALGORITHMS: Record<string, { kind: 'hmac' | 'rsa' | 'pss' | 'ecdsa'; hash: string; curve?: string; saltLength?: number }> = {
  HS256: { kind: 'hmac', hash: 'SHA-256' },
  HS384: { kind: 'hmac', hash: 'SHA-384' },
  HS512: { kind: 'hmac', hash: 'SHA-512' },
  RS256: { kind: 'rsa', hash: 'SHA-256' },
  RS384: { kind: 'rsa', hash: 'SHA-384' },
  RS512: { kind: 'rsa', hash: 'SHA-512' },
  PS256: { kind: 'pss', hash: 'SHA-256', saltLength: 32 },
  PS384: { kind: 'pss', hash: 'SHA-384', saltLength: 48 },
  PS512: { kind: 'pss', hash: 'SHA-512', saltLength: 64 },
  ES256: { kind: 'ecdsa', hash: 'SHA-256', curve: 'P-256' },
  ES384: { kind: 'ecdsa', hash: 'SHA-384', curve: 'P-384' },
  ES512: { kind: 'ecdsa', hash: 'SHA-512', curve: 'P-521' },
};

export function supportsVerification(alg: string): boolean {
  return alg in ALGORITHMS;
}

export function isSymmetric(alg: string): boolean {
  return ALGORITHMS[alg]?.kind === 'hmac';
}

function pemToBytes(pem: string): Uint8Array<ArrayBuffer> {
  if (/BEGIN RSA PUBLIC KEY/.test(pem)) {
    throw new Error('La clave está en formato PKCS#1 ("BEGIN RSA PUBLIC KEY"). Conviértela a "BEGIN PUBLIC KEY" (SPKI).');
  }
  if (/PRIVATE KEY/.test(pem)) {
    throw new Error('Pegaste una clave privada. Para verificar solo hace falta la clave pública: no compartas la privada.');
  }
  const body = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  try {
    return binaryToBytes(atob(body));
  } catch {
    throw new Error('La clave pública no es un PEM válido.');
  }
}

/**
 * Verifica la firma. Para HS* `key` es el secreto (texto); para RS/PS/ES, la
 * clave pública en PEM (SPKI) o un JWK en JSON.
 */
export async function verifySignature(decoded: DecodedJwt, key: string, secretIsBase64 = false): Promise<boolean> {
  const alg = String(decoded.header.alg ?? '');
  const spec = ALGORITHMS[alg];
  if (!spec) throw new Error(`No se puede verificar el algoritmo "${alg || 'none'}".`);
  const data = new TextEncoder().encode(`${decoded.parts[0]}.${decoded.parts[1]}`);
  const signature = base64UrlToBytes(decoded.signature);

  if (spec.kind === 'hmac') {
    const raw = secretIsBase64 ? base64UrlToBytes(key.trim()) : new TextEncoder().encode(key);
    const cryptoKey = await crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: spec.hash }, false, ['verify']);
    return crypto.subtle.verify('HMAC', cryptoKey, signature, data);
  }

  const importParams =
    spec.kind === 'ecdsa'
      ? { name: 'ECDSA', namedCurve: spec.curve! }
      : { name: spec.kind === 'pss' ? 'RSA-PSS' : 'RSASSA-PKCS1-v1_5', hash: spec.hash };
  const trimmed = key.trim();
  let cryptoKey: CryptoKey;
  if (trimmed.startsWith('{')) {
    let jwk: JsonWebKey;
    try {
      jwk = JSON.parse(trimmed);
    } catch {
      throw new Error('La clave JWK no es JSON válido.');
    }
    const { d: _private, ...publicJwk } = jwk as JsonWebKey & { d?: string };
    cryptoKey = await crypto.subtle.importKey('jwk', { ...publicJwk, key_ops: ['verify'] }, importParams, false, ['verify']);
  } else {
    cryptoKey = await crypto.subtle.importKey('spki', pemToBytes(trimmed), importParams, false, ['verify']);
  }

  const verifyParams =
    spec.kind === 'ecdsa'
      ? { name: 'ECDSA', hash: spec.hash }
      : spec.kind === 'pss'
        ? { name: 'RSA-PSS', saltLength: spec.saltLength! }
        : { name: 'RSASSA-PKCS1-v1_5' };
  return crypto.subtle.verify(verifyParams, cryptoKey, signature, data);
}

/** Token de ejemplo HS256 firmado con el secreto "divisioncero-secreto-de-ejemplo". */
export const SAMPLE_SECRET = 'divisioncero-secreto-de-ejemplo';

export const SAMPLE_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJodHRwczovL2F1dGguZWplbXBsby5jb20iLCJzdWIiOiJ1c3JfODQyMSIsIm5hbWUiOiJBbmEgUMOpcmV6IiwiZW1haWwiOiJhbmFAZWplbXBsby5jb20iLCJyb2xlcyI6WyJhZG1pbiJdLCJpYXQiOjE3OTU0Nzg0MDAsImV4cCI6MTc5ODA3MDQwMH0.B05SmaEHLX2cB-bvu1aKJOuYFT9M9TkE73YXwZWTYMA';
