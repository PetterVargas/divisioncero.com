/**
 * Análisis de encabezados de correo (RFC 5322) 100 % en el navegador: separa los
 * campos, reconstruye la ruta de servidores (`Received`), lee los resultados de
 * SPF, DKIM y DMARC y señala indicios de suplantación.
 */
import {
  addressDomain,
  domainsAligned,
  extractAddress,
  extractDisplayName,
  normalizeDomain,
} from '../../../../lib/herramientas/email-domain';
import { isPrivateOrReservedIp } from '../../whois-ip-y-dominio/_lib/whois';

export interface HeaderField {
  name: string;
  /** Valor desplegado (sin saltos de línea) y con las palabras MIME decodificadas. */
  value: string;
  raw: string;
}

export interface Hop {
  /** Posición cronológica empezando en 1 (el primer servidor que tocó el mensaje). */
  index: number;
  from: string | null;
  by: string | null;
  with: string | null;
  ips: string[];
  date: Date | null;
  /** Segundos desde el salto anterior (null si falta alguna fecha). */
  delaySeconds: number | null;
  raw: string;
}

export type AuthResult = 'pass' | 'fail' | 'softfail' | 'neutral' | 'none' | 'temperror' | 'permerror' | 'policy' | string;

export interface AuthCheck {
  method: 'spf' | 'dkim' | 'dmarc';
  result: AuthResult | null;
  /** Dominio evaluado (smtp.mailfrom, header.d/header.i o header.from). */
  domain: string | null;
  detail: string | null;
}

export type Severity = 'ok' | 'info' | 'warning' | 'danger';

export interface Finding {
  severity: Severity;
  title: string;
  detail: string;
}

export interface DkimSignature {
  domain: string | null;
  selector: string | null;
  algorithm: string | null;
}

export interface HeaderAnalysis {
  fields: HeaderField[];
  summary: {
    from: string | null;
    fromAddress: string | null;
    fromDomain: string | null;
    displayName: string | null;
    to: string | null;
    subject: string | null;
    date: string | null;
    messageId: string | null;
    returnPath: string | null;
    replyTo: string | null;
    sender: string | null;
    mailer: string | null;
  };
  hops: Hop[];
  /** Duración total entre el primer y el último salto con fecha, en segundos. */
  totalDelaySeconds: number | null;
  originIp: string | null;
  publicIps: string[];
  auth: AuthCheck[];
  authServer: string | null;
  dkimSignatures: DkimSignature[];
  findings: Finding[];
  verdict: Severity;
}

/** Corta el texto en la primera línea vacía (el cuerpo del mensaje) y despliega las líneas continuadas. */
export function parseHeaderFields(raw: string): HeaderField[] {
  const text = raw.replace(/\r\n?/g, '\n').replace(/^\s*\n/, '');
  const lines = text.split('\n');
  const fields: HeaderField[] = [];

  for (const line of lines) {
    if (line.trim() === '') {
      if (fields.length > 0) break; // Fin del encabezado: empieza el cuerpo.
      continue;
    }
    if (/^[ \t]/.test(line) && fields.length > 0) {
      const last = fields[fields.length - 1];
      last.raw += `\n${line}`;
      continue;
    }
    const match = line.match(/^([!-9;-~]+):[ \t]?(.*)$/);
    if (!match) continue;
    fields.push({ name: match[1], value: '', raw: match[2] });
  }

  for (const field of fields) {
    field.value = decodeMimeWords(field.raw.replace(/\n[ \t]+/g, ' ').trim());
  }
  return fields;
}

function decodeBytes(bytes: Uint8Array, charset: string): string {
  try {
    return new TextDecoder(charset.toLowerCase()).decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

/** Decodifica palabras codificadas RFC 2047: `=?UTF-8?B?...?=` y `=?ISO-8859-1?Q?...?=`. */
export function decodeMimeWords(value: string): string {
  const pattern = /=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g;
  // Los espacios entre dos palabras codificadas seguidas no forman parte del texto.
  const joined = value.replace(/(=\?[^?]+\?[bBqQ]\?[^?]*\?=)\s+(?==\?)/g, '$1');
  return joined.replace(pattern, (whole, charset: string, encoding: string, text: string) => {
    try {
      const cleanCharset = charset.split('*')[0];
      let bytes: Uint8Array;
      if (encoding.toUpperCase() === 'B') {
        const binary = atob(text);
        bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      } else {
        const decoded = text.replace(/_/g, ' ');
        const out: number[] = [];
        for (let i = 0; i < decoded.length; i++) {
          if (decoded[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(decoded.slice(i + 1, i + 3))) {
            out.push(parseInt(decoded.slice(i + 1, i + 3), 16));
            i += 2;
          } else {
            out.push(decoded.charCodeAt(i));
          }
        }
        bytes = Uint8Array.from(out);
      }
      return decodeBytes(bytes, cleanCharset);
    } catch {
      return whole;
    }
  });
}

const IPV4 = /(?<![\d.])(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}(?![\d.])/g;
const IPV6_BRACKETED = /\[(?:IPv6:)?([0-9a-fA-F:]*:[0-9a-fA-F:.]+)\]/g;

export function extractIps(text: string): string[] {
  const ips = new Set<string>();
  for (const match of text.matchAll(IPV6_BRACKETED)) {
    if (match[1].split(':').length >= 3) ips.add(match[1].toLowerCase());
  }
  for (const match of text.matchAll(IPV4)) ips.add(match[0]);
  return [...ips];
}

/** Fecha de un encabezado RFC 5322, ignorando comentarios como `(PST)`. */
export function parseMailDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const clean = value.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const time = Date.parse(clean);
  return Number.isNaN(time) ? null : new Date(time);
}

export function parseReceived(value: string): Omit<Hop, 'index' | 'delaySeconds'> {
  const semicolon = value.lastIndexOf(';');
  const datePart = semicolon >= 0 ? value.slice(semicolon + 1) : '';
  const body = semicolon >= 0 ? value.slice(0, semicolon) : value;
  // El texto que sigue a "from" hasta "by" describe al servidor que entregó el mensaje.
  const fromSection = body.match(/\bfrom\s+([\s\S]*?)(?=\s+by\s|\s+with\s|\s+id\s|\s+for\s|$)/i)?.[1] ?? '';
  const ipSource = fromSection || body;

  return {
    from: body.match(/\bfrom\s+([^\s;()]+)/i)?.[1] ?? null,
    by: body.match(/\bby\s+([^\s;()]+)/i)?.[1] ?? null,
    with: body.match(/\bwith\s+([^\s;()]+)/i)?.[1] ?? null,
    ips: extractIps(ipSource),
    date: parseMailDate(datePart),
    raw: value,
  };
}

/** Separa un valor `clave=valor; clave=valor` (DKIM-Signature, Authentication-Results). */
export function parseTagList(value: string): Record<string, string> {
  const tags: Record<string, string> = {};
  for (const part of value.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    tags[part.slice(0, eq).trim().toLowerCase()] = part.slice(eq + 1).replace(/\s+/g, '').trim();
  }
  return tags;
}

function stripComments(value: string): string {
  let out = '';
  let depth = 0;
  for (const char of value) {
    if (char === '(') depth++;
    else if (char === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0) out += char;
  }
  return out;
}

interface AuthResultsParsed {
  server: string | null;
  checks: AuthCheck[];
}

/** Lee un encabezado `Authentication-Results` (RFC 8601). */
export function parseAuthenticationResults(value: string): AuthResultsParsed {
  const segments = stripComments(value)
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  let server: string | null = null;
  if (segments[0] && !/^[a-z-]+=/i.test(segments[0])) {
    server = segments.shift()?.split(/\s+/)[0] ?? null;
  }
  const checks: AuthCheck[] = [];
  for (const segment of segments) {
    const match = segment.match(/^(spf|dkim|dmarc)\s*=\s*([a-z]+)(.*)$/i);
    if (!match) continue;
    const method = match[1].toLowerCase() as AuthCheck['method'];
    const props: Record<string, string> = {};
    for (const prop of match[3].matchAll(/([a-z]+\.[a-z-]+)=("?)([^\s"]+)\2/gi)) {
      props[prop[1].toLowerCase()] = prop[3];
    }
    let domain: string | null = null;
    if (method === 'spf') domain = props['smtp.mailfrom'] ?? props['smtp.helo'] ?? null;
    if (method === 'dkim') domain = props['header.d'] ?? props['header.i'] ?? null;
    if (method === 'dmarc') domain = props['header.from'] ?? null;
    if (domain) domain = normalizeDomain(domain.slice(domain.lastIndexOf('@') + 1));
    checks.push({ method, result: match[2].toLowerCase(), domain, detail: segment });
  }
  return { server, checks };
}

function header(fields: HeaderField[], name: string): string | null {
  const lower = name.toLowerCase();
  return fields.find((f) => f.name.toLowerCase() === lower)?.value ?? null;
}

function headers(fields: HeaderField[], name: string): string[] {
  const lower = name.toLowerCase();
  return fields.filter((f) => f.name.toLowerCase() === lower).map((f) => f.value);
}

function buildHops(fields: HeaderField[]): Hop[] {
  // Cada servidor agrega su "Received" arriba: se invierten para leerlos en orden cronológico.
  const received = headers(fields, 'Received').reverse();
  let previous: Date | null = null;
  return received.map((value, i) => {
    const parsed = parseReceived(value);
    const delaySeconds =
      parsed.date && previous ? Math.round((parsed.date.getTime() - previous.getTime()) / 1000) : null;
    if (parsed.date) previous = parsed.date;
    return { ...parsed, index: i + 1, delaySeconds };
  });
}

const RESULT_LABEL: Record<string, string> = {
  pass: 'aprobó',
  fail: 'falló',
  softfail: 'falló de forma suave (softfail)',
  neutral: 'es neutral',
  none: 'no se evaluó (none)',
  temperror: 'tuvo un error temporal',
  permerror: 'tuvo un error permanente',
  policy: 'no se aplicó por política',
};

function authFinding(check: AuthCheck | undefined, method: string, explanation: string): Finding {
  const name = method.toUpperCase();
  if (!check || !check.result) {
    return {
      severity: 'warning',
      title: `${name}: sin resultado`,
      detail: `El encabezado no registra una evaluación ${name}. ${explanation}`,
    };
  }
  const label = RESULT_LABEL[check.result] ?? check.result;
  const domain = check.domain ? ` para ${check.domain}` : '';
  if (check.result === 'pass') {
    return { severity: 'ok', title: `${name}: pass`, detail: `${name} ${label}${domain}. ${explanation}` };
  }
  const severity: Severity = check.result === 'fail' ? 'danger' : 'warning';
  return { severity, title: `${name}: ${check.result}`, detail: `${name} ${label}${domain}. ${explanation}` };
}

export function analyzeHeaders(raw: string): HeaderAnalysis {
  const fields = parseHeaderFields(raw);
  const from = header(fields, 'From');
  const fromAddress = from ? extractAddress(from) : null;
  const fromDomain = addressDomain(fromAddress);
  const displayName = from ? extractDisplayName(from) : null;
  const returnPath = header(fields, 'Return-Path');
  const replyTo = header(fields, 'Reply-To');
  const sender = header(fields, 'Sender');
  const messageId = header(fields, 'Message-ID');

  const hops = buildHops(fields);
  const dated = hops.filter((h) => h.date);
  const totalDelaySeconds =
    dated.length >= 2
      ? Math.round((dated[dated.length - 1].date!.getTime() - dated[0].date!.getTime()) / 1000)
      : null;

  const publicIps = [...new Set(hops.flatMap((h) => h.ips).filter((ip) => !isPrivateOrReservedIp(ip)))];
  const xOriginating = header(fields, 'X-Originating-IP') ?? header(fields, 'X-Sender-IP');
  const xOriginatingIp = xOriginating ? extractIps(xOriginating)[0] ?? null : null;
  const originIp =
    xOriginatingIp ?? hops.flatMap((h) => h.ips).find((ip) => !isPrivateOrReservedIp(ip)) ?? null;

  // El Authentication-Results de más arriba lo agrega el servidor que recibió el mensaje.
  const authHeaders = headers(fields, 'Authentication-Results');
  const arcAuth = headers(fields, 'ARC-Authentication-Results');
  const parsedAuth = (authHeaders.length ? authHeaders : arcAuth).map(parseAuthenticationResults);
  const authServer = parsedAuth[0]?.server ?? null;
  const allChecks = parsedAuth.flatMap((p) => p.checks);
  const pick = (method: AuthCheck['method']) => allChecks.find((c) => c.method === method);

  let spf = pick('spf');
  const receivedSpf = header(fields, 'Received-SPF');
  if (!spf && receivedSpf) {
    const result = receivedSpf.match(/^\s*([a-z]+)/i)?.[1]?.toLowerCase() ?? null;
    const envelope = receivedSpf.match(/envelope-from=("?)([^\s;"]+)\1/i)?.[2] ?? null;
    spf = { method: 'spf', result, domain: addressDomain(extractAddress(envelope ?? '')) ?? envelope, detail: receivedSpf };
  }
  const dkimChecks = allChecks.filter((c) => c.method === 'dkim');
  const dkim = dkimChecks.find((c) => c.result === 'pass') ?? dkimChecks[0];
  const dmarc = pick('dmarc');
  const auth: AuthCheck[] = [
    spf ?? { method: 'spf', result: null, domain: null, detail: null },
    dkim ?? { method: 'dkim', result: null, domain: null, detail: null },
    dmarc ?? { method: 'dmarc', result: null, domain: null, detail: null },
  ];

  const dkimSignatures: DkimSignature[] = headers(fields, 'DKIM-Signature').map((value) => {
    const tags = parseTagList(value);
    return { domain: tags.d ? normalizeDomain(tags.d) : null, selector: tags.s ?? null, algorithm: tags.a ?? null };
  });

  const findings: Finding[] = [];

  if (fields.length === 0) {
    findings.push({
      severity: 'warning',
      title: 'No se encontraron encabezados',
      detail: 'Pega el encabezado completo, con líneas del tipo "Nombre: valor" (por ejemplo "From:", "Received:").',
    });
  } else if (hops.length === 0) {
    findings.push({
      severity: 'info',
      title: 'No hay líneas "Received"',
      detail:
        'Sin ellas no se puede reconstruir la ruta del mensaje. Asegúrate de copiar el encabezado original completo ("Mostrar original" en Gmail, "Ver código fuente" en Outlook).',
    });
  }

  if (fields.length > 0) {
    findings.push(authFinding(spf, 'spf', 'SPF comprueba que el servidor que envió el mensaje está autorizado por el dominio del remitente técnico (Return-Path).'));
    findings.push(authFinding(dkim, 'dkim', 'DKIM comprueba con una firma criptográfica que el mensaje no se modificó y quién lo firmó.'));
    findings.push(authFinding(dmarc, 'dmarc', 'DMARC exige que SPF o DKIM aprueben con un dominio alineado con el remitente visible (From).'));
  }

  if (displayName && fromAddress) {
    const nameAddress = extractAddress(displayName);
    if (nameAddress && nameAddress !== fromAddress) {
      findings.push({
        severity: 'danger',
        title: 'El nombre visible contiene otra dirección',
        detail: `El remitente se muestra como "${displayName}", pero la dirección real es ${fromAddress}. Es una técnica común para suplantar a alguien.`,
      });
    }
  }

  const returnPathDomain = addressDomain(returnPath ? extractAddress(returnPath) : null);
  if (fromDomain && returnPathDomain && !domainsAligned(fromDomain, returnPathDomain)) {
    findings.push({
      severity: 'info',
      title: 'Return-Path distinto del From',
      detail: `El remitente técnico (${returnPathDomain}) no coincide con el visible (${fromDomain}). Es normal en boletines y plataformas de envío, pero en un correo personal o de un banco es sospechoso.`,
    });
  }

  const replyToAddress = replyTo ? extractAddress(replyTo) : null;
  const replyToDomain = addressDomain(replyToAddress);
  if (fromDomain && replyToDomain && !domainsAligned(fromDomain, replyToDomain)) {
    findings.push({
      severity: 'warning',
      title: 'Las respuestas van a otro dominio',
      detail: `Si respondes, el mensaje irá a ${replyToAddress} (${replyToDomain}) y no a ${fromDomain}. Es típico del fraude del CEO y de facturas falsas.`,
    });
  }

  if (fromDomain && spf?.result === 'pass' && spf.domain && !domainsAligned(fromDomain, spf.domain) && dmarc?.result !== 'pass') {
    findings.push({
      severity: 'warning',
      title: 'SPF aprobó con otro dominio',
      detail: `SPF aprobó para ${spf.domain}, que no está alineado con ${fromDomain}: no prueba que el mensaje venga del remitente visible.`,
    });
  }

  if (fromDomain && dkimSignatures.length > 0 && !dkimSignatures.some((s) => s.domain && domainsAligned(s.domain, fromDomain))) {
    findings.push({
      severity: 'info',
      title: 'Firmado DKIM por otro dominio',
      detail: `El mensaje está firmado por ${dkimSignatures.map((s) => s.domain).filter(Boolean).join(', ')} y no por ${fromDomain}.`,
    });
  }

  const messageIdDomain = messageId?.match(/@([^>\s]+)>?/)?.[1];
  if (fromDomain && messageIdDomain && !domainsAligned(fromDomain, messageIdDomain)) {
    findings.push({
      severity: 'info',
      title: 'Message-ID de otro dominio',
      detail: `El identificador del mensaje lo generó ${normalizeDomain(messageIdDomain)}. Suele indicar la plataforma de envío real (Gmail, Outlook, un servicio de marketing).`,
    });
  }

  const headerDate = parseMailDate(header(fields, 'Date'));
  const firstHopDate = dated[0]?.date ?? null;
  if (headerDate && firstHopDate) {
    const diff = (firstHopDate.getTime() - headerDate.getTime()) / 1000;
    if (diff < -15 * 60) {
      findings.push({
        severity: 'warning',
        title: 'Fecha del mensaje en el futuro',
        detail: 'La fecha del campo "Date" es posterior a la del primer servidor. Puede ser un reloj mal configurado o una fecha falsificada.',
      });
    } else if (diff > 24 * 3600) {
      findings.push({
        severity: 'info',
        title: 'Envío muy demorado',
        detail: 'Pasó más de un día entre la fecha del mensaje y su primer salto. Puede ser una cola de envío o un mensaje reenviado.',
      });
    }
  }

  if (hops.some((h) => h.delaySeconds !== null && h.delaySeconds < -300)) {
    findings.push({
      severity: 'info',
      title: 'Saltos con hora inconsistente',
      detail: 'Algún servidor registró una hora anterior a la del servidor previo. Suele deberse a relojes desincronizados.',
    });
  }

  const order: Severity[] = ['ok', 'info', 'warning', 'danger'];
  const verdict = fields.length
    ? findings.reduce<Severity>((worst, f) => (order.indexOf(f.severity) > order.indexOf(worst) ? f.severity : worst), 'ok')
    : 'warning';

  return {
    fields,
    summary: {
      from,
      fromAddress,
      fromDomain,
      displayName,
      to: header(fields, 'To'),
      subject: header(fields, 'Subject'),
      date: header(fields, 'Date'),
      messageId,
      returnPath,
      replyTo,
      sender,
      mailer: header(fields, 'X-Mailer') ?? header(fields, 'User-Agent'),
    },
    hops,
    totalDelaySeconds,
    originIp,
    publicIps,
    auth,
    authServer,
    dkimSignatures,
    findings,
    verdict,
  };
}

/** "3 s", "2 min 5 s", "1 h 4 min". */
export function formatDelay(seconds: number | null): string {
  if (seconds === null) return '—';
  const sign = seconds < 0 ? '-' : '';
  let s = Math.abs(seconds);
  if (s < 60) return `${sign}${s} s`;
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  s -= m * 60;
  if (h > 0) return `${sign}${h} h ${m} min`;
  return `${sign}${m} min${s ? ` ${s} s` : ''}`;
}

export const SAMPLE_HEADERS = `Delivered-To: ana.perez@ejemplo.com
Received: by 2002:a05:7300:5c0e:b0:12a:1b2c:3d4e with SMTP id h14csp123456dyb;
        Tue, 24 Nov 2026 07:42:19 -0800 (PST)
Received: from mail.facturas-pago.xyz (mail.facturas-pago.xyz. [203.0.113.45])
        by mx.google.com with ESMTPS id d9-20020a05620a0d4900b006b5c1;
        Tue, 24 Nov 2026 07:42:17 -0800 (PST)
Received: from [192.168.1.20] (unknown [198.51.100.23])
        by mail.facturas-pago.xyz (Postfix) with ESMTPSA id 4F1A2B3C4D;
        Tue, 24 Nov 2026 15:42:10 +0000 (UTC)
Authentication-Results: mx.google.com;
       dkim=pass header.i=@facturas-pago.xyz header.s=mail header.b=Xy12Ab3c;
       spf=pass (google.com: domain of soporte@facturas-pago.xyz designates 203.0.113.45 as permitted sender) smtp.mailfrom=soporte@facturas-pago.xyz;
       dmarc=fail (p=REJECT sp=REJECT dis=NONE) header.from=banco-ejemplo.com
Return-Path: <soporte@facturas-pago.xyz>
DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=facturas-pago.xyz; s=mail;
        h=from:to:subject:date:message-id; bh=abc123=; b=Xy12Ab3c
From: "Banco Ejemplo <seguridad@banco-ejemplo.com>" <alertas@banco-ejemplo.com>
Reply-To: pagos.urgentes@correo-seguro.top
To: ana.perez@ejemplo.com
Subject: =?UTF-8?B?QWN0dWFsaXphIHR1IGluZm9ybWFjacOzbiBob3k=?=
Date: Tue, 24 Nov 2026 15:42:08 +0000
Message-ID: <20261124154208.4F1A2B3C4D@mail.facturas-pago.xyz>
X-Mailer: PHPMailer 6.8.0
MIME-Version: 1.0
Content-Type: text/html; charset=UTF-8
`;
