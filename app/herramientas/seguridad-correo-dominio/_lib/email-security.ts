/**
 * Revisión de la configuración de correo de un dominio: MX, SPF, DMARC, DKIM
 * (selectores comunes), MTA-STS, TLS-RPT, BIMI y DNSSEC, con una nota de 0 a 100.
 * El análisis de cada registro es puro (sin red) para poder probarlo.
 */
import { dnsQuery, txtRecords } from '../../../../lib/herramientas/doh';
import { organizationalDomain } from '../../../../lib/herramientas/email-domain';

export type Status = 'ok' | 'warning' | 'danger' | 'info';

export interface Check {
  id: 'mx' | 'spf' | 'dmarc' | 'dkim' | 'mta-sts' | 'tls-rpt' | 'bimi' | 'dnssec';
  title: string;
  status: Status;
  summary: string;
  records: string[];
  notes: string[];
  points: number;
  maxPoints: number;
}

export interface SpfAnalysis {
  status: Status;
  summary: string;
  notes: string[];
  lookups: number;
  allQualifier: string | null;
}

/** Mecanismos SPF que consumen una consulta DNS (límite de 10, RFC 7208 §4.6.4). */
const LOOKUP_MECHANISMS = /^[+\-~?]?(include:|a\b|a:|a\/|mx\b|mx:|mx\/|ptr|exists:|redirect=)/i;

export function analyzeSpf(records: string[]): SpfAnalysis {
  const spf = records.filter((r) => /^v=spf1(\s|$)/i.test(r.trim()));
  if (spf.length === 0) {
    return {
      status: 'danger',
      summary: 'No tiene registro SPF: cualquier servidor puede enviar correo en nombre del dominio sin que se detecte.',
      notes: ['Crea un registro TXT que empiece por "v=spf1", liste tus servidores de envío y termine en "-all" o "~all".'],
      lookups: 0,
      allQualifier: null,
    };
  }
  if (spf.length > 1) {
    return {
      status: 'danger',
      summary: `Tiene ${spf.length} registros SPF. Solo puede haber uno: con varios, SPF devuelve error (permerror) y no protege.`,
      notes: ['Une todos los mecanismos en un único registro "v=spf1 ...".'],
      lookups: 0,
      allQualifier: null,
    };
  }

  const terms = spf[0].trim().split(/\s+/).slice(1);
  const notes: string[] = [];
  const lookups = terms.filter((t) => LOOKUP_MECHANISMS.test(t)).length;
  const all = terms.find((t) => /^[+\-~?]?all$/i.test(t));
  const allQualifier = all ? (/^[+\-~?]/.test(all) ? all[0] : '+') : null;
  let status: Status = 'ok';

  if (terms.some((t) => /^[+]?ptr/i.test(t))) {
    notes.push('Usa el mecanismo "ptr", que está desaconsejado (lento y poco fiable). Reemplázalo por ip4/ip6 o include.');
    status = 'warning';
  }
  if (lookups > 10) {
    notes.push(`Requiere unas ${lookups} consultas DNS directas y el límite es 10: los receptores lo tratarán como error (permerror).`);
    status = 'danger';
  } else if (lookups >= 8) {
    notes.push(`Usa ${lookups} de las 10 consultas DNS permitidas (sin contar las de cada include). Está cerca del límite.`);
    if (status === 'ok') status = 'warning';
  }

  let summary: string;
  if (allQualifier === '+') {
    status = 'danger';
    summary = 'Termina en "+all": autoriza a cualquier servidor del mundo a enviar como tu dominio.';
  } else if (allQualifier === '?') {
    status = 'danger';
    summary = 'Termina en "?all" (neutral): no indica qué hacer con los servidores no autorizados, así que no protege.';
  } else if (allQualifier === '~') {
    summary = 'Termina en "~all" (softfail): los servidores no autorizados se marcan como sospechosos. Con DMARC en reject es suficiente.';
  } else if (allQualifier === '-') {
    summary = 'Termina en "-all" (fail): los servidores no autorizados se rechazan. Es la configuración más estricta.';
  } else if (terms.some((t) => /^redirect=/i.test(t))) {
    summary = 'Delega la política en otro dominio con "redirect=". Revisa que ese registro termine en "-all" o "~all".';
  } else {
    if (status === 'ok') status = 'warning';
    summary = 'No tiene mecanismo "all" al final: el resultado para servidores no listados es neutral.';
  }
  if (spf[0].length > 450) notes.push('El registro es muy largo; algunos servidores DNS tienen problemas con respuestas grandes.');

  return { status, summary, notes, lookups, allQualifier };
}

export interface DmarcAnalysis {
  status: Status;
  summary: string;
  notes: string[];
  policy: string | null;
  tags: Record<string, string>;
}

export function parseDmarcTags(record: string): Record<string, string> {
  const tags: Record<string, string> = {};
  for (const part of record.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    tags[part.slice(0, eq).trim().toLowerCase()] = part.slice(eq + 1).trim();
  }
  return tags;
}

export function analyzeDmarc(records: string[], inheritedFrom?: string): DmarcAnalysis {
  const dmarc = records.filter((r) => /^v=DMARC1\s*(;|$)/i.test(r.trim()));
  if (dmarc.length === 0) {
    return {
      status: 'danger',
      summary: 'No tiene registro DMARC: los receptores no saben qué hacer con correos que suplantan al dominio y no recibes reportes.',
      notes: ['Empieza con "v=DMARC1; p=none; rua=mailto:dmarc@tudominio" para recibir reportes y sube luego a quarantine y reject.'],
      policy: null,
      tags: {},
    };
  }
  if (dmarc.length > 1) {
    return {
      status: 'danger',
      summary: 'Tiene más de un registro DMARC; los receptores lo ignoran por completo.',
      notes: ['Deja un único registro TXT en _dmarc.'],
      policy: null,
      tags: {},
    };
  }

  const tags = parseDmarcTags(dmarc[0]);
  const policy = tags.p?.toLowerCase() ?? null;
  const notes: string[] = [];
  let status: Status;
  let summary: string;

  if (inheritedFrom) notes.push(`El subdominio no tiene registro propio: aplica el de ${inheritedFrom}${tags.sp ? ` con sp=${tags.sp}` : ''}.`);

  if (policy === 'reject') {
    status = 'ok';
    summary = 'Política "reject": los correos que suplantan al dominio se rechazan. Es la máxima protección.';
  } else if (policy === 'quarantine') {
    status = 'ok';
    summary = 'Política "quarantine": los correos que suplantan al dominio van a spam. Considera subir a "reject".';
  } else if (policy === 'none') {
    status = 'warning';
    summary = 'Política "none": solo monitorea. Los correos que suplantan al dominio se entregan igual.';
  } else {
    status = 'danger';
    summary = 'El registro no tiene una política "p=" válida, así que se ignora.';
  }

  const pct = tags.pct ? Number(tags.pct) : 100;
  if (policy !== 'none' && pct < 100) {
    notes.push(`Solo aplica la política al ${pct} % de los correos (pct=${pct}).`);
    if (status === 'ok') status = 'warning';
  }
  if (tags.sp?.toLowerCase() === 'none' && policy !== 'none') {
    notes.push('Los subdominios tienen sp=none: un atacante puede suplantar cualquier subdominio.');
    if (status === 'ok') status = 'warning';
  }
  if (!tags.rua) notes.push('No define "rua": no recibirás reportes de quién envía correo con tu dominio.');
  if (tags.adkim?.toLowerCase() === 's' || tags.aspf?.toLowerCase() === 's') {
    notes.push('Usa alineación estricta (adkim/aspf=s): los subdominios deben coincidir exactamente.');
  }

  return { status, summary, notes, policy, tags };
}

/** Selectores DKIM habituales de los proveedores más usados. No hay forma de listar todos. */
export const COMMON_DKIM_SELECTORS = [
  'default', 'google', 'selector1', 'selector2', 'k1', 'k2', 'k3', 's1', 's2', 'dkim', 'mail', 'smtp',
  'mx', 'email', 'key1', 'key2', 'mandrill', 'mailjet', 'zoho', 'zmail', 'sendgrid', 'smtpapi', 'amazonses',
  'pm', 'mte1', 'everlytic', 'mxvault', 'sig1', 'protonmail', 'protonmail2', 'protonmail3', 'fm1', 'fm2', 'fm3',
  'hs1', 'hs2', 'cm', 'dk', 'mailo', 'turbo-smtp',
];

export interface DkimKey {
  selector: string;
  record: string;
  keyType: string;
  bits: number | null;
  revoked: boolean;
  testing: boolean;
}

export function parseDkimRecord(selector: string, record: string): DkimKey | null {
  const tags = parseDmarcTags(record);
  if (!('p' in tags) && !/^v=DKIM1/i.test(record)) return null;
  const keyType = (tags.k ?? 'rsa').toLowerCase();
  const p = (tags.p ?? '').replace(/\s+/g, '');
  let bits: number | null = null;
  if (p && keyType === 'rsa') {
    // Longitud aproximada de la clave RSA según el tamaño de la clave pública DER en Base64.
    const bytes = Math.floor((p.length * 3) / 4);
    bits = bytes >= 520 ? 4096 : bytes >= 270 ? 2048 : bytes >= 140 ? 1024 : 512;
  } else if (keyType === 'ed25519') {
    bits = 256;
  }
  return { selector, record, keyType, bits, revoked: p === '', testing: (tags.t ?? '').toLowerCase().includes('y') };
}

function statusPoints(status: Status, max: number): number {
  if (status === 'ok') return max;
  if (status === 'warning') return Math.round(max / 2);
  return 0;
}

export interface DomainReport {
  domain: string;
  checkedAt: string;
  hasMx: boolean;
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  checks: Check[];
}

async function safeTxt(name: string) {
  try {
    return await txtRecords(name);
  } catch {
    return null;
  }
}

export async function checkDomain(
  domain: string,
  extraSelectors: string[] = [],
  onProgress?: (label: string) => void,
): Promise<DomainReport> {
  const checks: Check[] = [];

  onProgress?.('Consultando MX y SPF');
  const [mx, rootTxt] = await Promise.all([dnsQuery(domain, 'MX'), txtRecords(domain)]);
  if (mx.status === 3 && rootTxt.status === 3) {
    throw new Error(`El dominio ${domain} no existe en el DNS (NXDOMAIN).`);
  }

  const mxHosts = mx.answers
    .map((a) => a.data.trim().split(/\s+/))
    .map(([prio, host]) => ({ prio: Number(prio), host: (host ?? '').replace(/\.$/, '') }))
    .sort((a, b) => a.prio - b.prio);
  const nullMx = mxHosts.length === 1 && (mxHosts[0].host === '' || mxHosts[0].host === '.');
  const hasMx = mxHosts.length > 0 && !nullMx;
  checks.push({
    id: 'mx',
    title: 'Servidores de correo (MX)',
    status: hasMx ? 'ok' : 'info',
    summary: hasMx
      ? `Recibe correo en ${mxHosts.length} servidor${mxHosts.length > 1 ? 'es' : ''}.`
      : nullMx
        ? 'Declara un "MX nulo": el dominio indica que no recibe correo.'
        : 'No tiene registros MX: el dominio no recibe correo. Aun así debe tener SPF "-all" y DMARC "reject" para que no lo suplanten.',
    records: mxHosts.map((m) => `${m.prio} ${m.host}`),
    notes: [],
    points: 0,
    maxPoints: 0,
  });

  const spf = analyzeSpf(rootTxt.records);
  checks.push({
    id: 'spf',
    title: 'SPF',
    status: spf.status,
    summary: spf.summary,
    records: rootTxt.records.filter((r) => /^v=spf1/i.test(r)),
    notes: spf.notes,
    points: statusPoints(spf.status, 25),
    maxPoints: 25,
  });

  onProgress?.('Consultando DMARC');
  let dmarcTxt = await safeTxt(`_dmarc.${domain}`);
  let inherited: string | undefined;
  const org = organizationalDomain(domain);
  if ((!dmarcTxt || !dmarcTxt.records.some((r) => /^v=DMARC1/i.test(r))) && org !== domain) {
    const orgTxt = await safeTxt(`_dmarc.${org}`);
    if (orgTxt?.records.some((r) => /^v=DMARC1/i.test(r))) {
      dmarcTxt = orgTxt;
      inherited = org;
    }
  }
  const dmarc = analyzeDmarc(dmarcTxt?.records ?? [], inherited);
  const dmarcMax = 35;
  const dmarcPoints =
    dmarc.policy === 'reject' ? dmarcMax : dmarc.policy === 'quarantine' ? 28 : dmarc.policy === 'none' ? 12 : 0;
  checks.push({
    id: 'dmarc',
    title: 'DMARC',
    status: dmarc.status,
    summary: dmarc.summary,
    records: (dmarcTxt?.records ?? []).filter((r) => /^v=DMARC1/i.test(r)),
    notes: dmarc.notes,
    points: dmarc.status === 'warning' && dmarc.policy !== 'none' ? Math.min(dmarcPoints, 24) : dmarcPoints,
    maxPoints: dmarcMax,
  });

  onProgress?.('Buscando claves DKIM');
  const selectors = [...new Set([...extraSelectors.map((s) => s.trim().toLowerCase()).filter(Boolean), ...COMMON_DKIM_SELECTORS])];
  const dkimResults = await Promise.all(
    selectors.map(async (selector) => {
      const txt = await safeTxt(`${selector}._domainkey.${domain}`);
      const record = txt?.records.find((r) => /(^|;)\s*p=/i.test(r) || /^v=DKIM1/i.test(r));
      return record ? parseDkimRecord(selector, record) : null;
    }),
  );
  const keys = dkimResults.filter((k): k is DkimKey => k !== null);
  const activeKeys = keys.filter((k) => !k.revoked);
  const dkimNotes = keys.map((k) => {
    const size = k.bits ? `${k.keyType.toUpperCase()} ~${k.bits} bits` : k.keyType.toUpperCase();
    if (k.revoked) return `Selector "${k.selector}": clave revocada (p= vacío).`;
    const weak = k.keyType === 'rsa' && k.bits !== null && k.bits < 2048 ? ' — débil, usa 2048 bits' : '';
    return `Selector "${k.selector}": ${size}${k.testing ? ' (modo prueba t=y)' : ''}${weak}.`;
  });
  const weakKey = activeKeys.some((k) => k.keyType === 'rsa' && k.bits !== null && k.bits < 2048);
  // Sin selector conocido no se puede afirmar que falte DKIM: en ese caso no suma ni resta a la nota.
  const dkimStatus: Status = activeKeys.length === 0 ? 'info' : weakKey ? 'warning' : 'ok';
  checks.push({
    id: 'dkim',
    title: 'DKIM',
    status: dkimStatus,
    summary:
      activeKeys.length > 0
        ? `Se encontraron ${activeKeys.length} clave${activeKeys.length > 1 ? 's' : ''} DKIM activa${activeKeys.length > 1 ? 's' : ''}.`
        : 'No se encontró DKIM entre los selectores comunes. Puede usar un selector propio: búscalo en "s=" del encabezado DKIM-Signature de un correo del dominio y escríbelo arriba. No cuenta en la nota.',
    records: keys.map((k) => `${k.selector}._domainkey: ${k.record}`),
    notes: dkimNotes,
    points: activeKeys.length === 0 ? 0 : weakKey ? 10 : 20,
    maxPoints: activeKeys.length === 0 ? 0 : 20,
  });

  onProgress?.('Consultando MTA-STS, TLS-RPT y BIMI');
  const [mtaSts, tlsRpt, bimi] = await Promise.all([
    safeTxt(`_mta-sts.${domain}`),
    safeTxt(`_smtp._tls.${domain}`),
    safeTxt(`default._bimi.${domain}`),
  ]);

  const mtaRecord = mtaSts?.records.find((r) => /^v=STSv1/i.test(r));
  checks.push({
    id: 'mta-sts',
    title: 'MTA-STS',
    status: mtaRecord ? 'ok' : hasMx ? 'warning' : 'info',
    summary: mtaRecord
      ? 'Publica MTA-STS: obliga a cifrar con TLS el correo que recibe y evita ataques de degradación.'
      : 'No publica MTA-STS: el correo entrante puede viajar sin cifrar si un atacante interfiere la conexión.',
    records: mtaRecord ? [mtaRecord] : [],
    notes: mtaRecord ? ['La política completa está en https://mta-sts.' + domain + '/.well-known/mta-sts.txt.'] : [],
    points: mtaRecord ? 8 : 0,
    maxPoints: hasMx ? 8 : 0,
  });

  const tlsRecord = tlsRpt?.records.find((r) => /^v=TLSRPTv1/i.test(r));
  checks.push({
    id: 'tls-rpt',
    title: 'TLS-RPT',
    status: tlsRecord ? 'ok' : hasMx ? 'warning' : 'info',
    summary: tlsRecord
      ? 'Recibe reportes de fallos de cifrado TLS en la entrega de correo.'
      : 'No recibe reportes TLS-RPT: no sabrás si otros servidores no logran entregarte correo cifrado.',
    records: tlsRecord ? [tlsRecord] : [],
    notes: [],
    points: tlsRecord ? 5 : 0,
    maxPoints: hasMx ? 5 : 0,
  });

  const bimiRecord = bimi?.records.find((r) => /^v=BIMI1/i.test(r));
  checks.push({
    id: 'bimi',
    title: 'BIMI',
    status: bimiRecord ? 'ok' : 'info',
    summary: bimiRecord
      ? 'Publica BIMI: los clientes compatibles muestran el logo de la marca junto a los correos autenticados.'
      : 'No publica BIMI (opcional). Requiere DMARC en quarantine o reject.',
    records: bimiRecord ? [bimiRecord] : [],
    notes: [],
    points: 0,
    maxPoints: 0,
  });

  const dnssec = rootTxt.authenticated || mx.authenticated;
  checks.push({
    id: 'dnssec',
    title: 'DNSSEC',
    status: dnssec ? 'ok' : 'warning',
    summary: dnssec
      ? 'Las respuestas DNS están firmadas y validadas con DNSSEC.'
      : 'Las respuestas DNS no están validadas con DNSSEC: un atacante podría falsificarlas.',
    records: [],
    notes: [],
    points: dnssec ? 7 : 0,
    maxPoints: 7,
  });

  const max = checks.reduce((s, c) => s + c.maxPoints, 0);
  const earned = checks.reduce((s, c) => s + c.points, 0);
  const score = max ? Math.round((earned / max) * 100) : 0;
  const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : score >= 35 ? 'D' : 'F';

  return { domain, checkedAt: new Date().toISOString(), hasMx, score, grade, checks };
}
