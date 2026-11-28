/**
 * Descubrimiento de subdominios con Certificate Transparency: todos los
 * certificados TLS públicos quedan en registros abiertos, y crt.sh permite
 * buscarlos por dominio. Cada nombre incluido en un certificado revela un
 * host que existió (o existe) aunque no esté enlazado en ningún sitio.
 */
import { dnsQuery } from '../../../../lib/herramientas/doh';

export interface CrtShEntry {
  id: number;
  issuer_name: string;
  common_name: string;
  name_value: string;
  not_before: string;
  not_after: string;
  serial_number?: string;
}

export interface Subdomain {
  name: string;
  /** Aparece como comodín (*.nombre). */
  wildcard: boolean;
  certificates: number;
  firstSeen: string;
  lastSeen: string;
  /** Algún certificado vigente lo incluye. */
  active: boolean;
  issuers: string[];
  resolves?: boolean;
  ips?: string[];
}

export interface CtResult {
  domain: string;
  subdomains: Subdomain[];
  totalCertificates: number;
  issuers: { name: string; count: number }[];
  queriedAt: string;
}

/** Organización emisora a partir del DN: "C=US, O=Let's Encrypt, CN=R3" → "Let's Encrypt". */
export function issuerOrganization(dn: string): string {
  return dn.match(/O=("[^"]+"|[^,]+)/)?.[1]?.replace(/^"|"$/g, '').trim() ?? dn.match(/CN=([^,]+)/)?.[1]?.trim() ?? dn;
}

export function aggregate(domain: string, entries: CrtShEntry[], now = new Date()): CtResult {
  const map = new Map<string, Subdomain & { issuerSet: Set<string> }>();
  const issuerCounts = new Map<string, number>();
  const certIds = new Set<number>();

  for (const entry of entries) {
    certIds.add(entry.id);
    const issuer = issuerOrganization(entry.issuer_name);
    issuerCounts.set(issuer, (issuerCounts.get(issuer) ?? 0) + 1);
    const active = new Date(entry.not_after) > now;
    const names = new Set(
      `${entry.common_name ?? ''}\n${entry.name_value ?? ''}`
        .split(/\s+/)
        .map((n) => n.trim().toLowerCase().replace(/\.$/, ''))
        .filter((n) => n === domain || n.endsWith(`.${domain}`) || n === `*.${domain}`),
    );
    for (const raw of names) {
      const wildcard = raw.startsWith('*.');
      const name = wildcard ? raw.slice(2) : raw;
      const key = `${wildcard ? '*' : ''}${name}`;
      const current = map.get(key);
      if (!current) {
        map.set(key, {
          name,
          wildcard,
          certificates: 1,
          firstSeen: entry.not_before,
          lastSeen: entry.not_after,
          active,
          issuers: [],
          issuerSet: new Set([issuer]),
        });
      } else {
        current.certificates++;
        if (entry.not_before < current.firstSeen) current.firstSeen = entry.not_before;
        if (entry.not_after > current.lastSeen) current.lastSeen = entry.not_after;
        current.active ||= active;
        current.issuerSet.add(issuer);
      }
    }
  }

  // Orden jerárquico: ejemplo.com, a.ejemplo.com, b.a.ejemplo.com…
  const sortKey = (n: string) => n.split('.').reverse().join('.');
  const subdomains = [...map.values()]
    .map(({ issuerSet, ...rest }) => ({ ...rest, issuers: [...issuerSet] }))
    .sort((a, b) => sortKey(a.name).localeCompare(sortKey(b.name)) || Number(a.wildcard) - Number(b.wildcard));

  return {
    domain,
    subdomains,
    totalCertificates: certIds.size,
    issuers: [...issuerCounts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    queriedAt: now.toISOString(),
  };
}

export async function fetchCertificates(domain: string, onlyValid: boolean, signal?: AbortSignal): Promise<CrtShEntry[]> {
  const url = `https://crt.sh/?q=${encodeURIComponent(`%.${domain}`)}&output=json${onlyValid ? '&exclude=expired' : ''}`;
  let lastError: unknown;
  // crt.sh suele responder 502/503 cuando está saturado: se reintenta una vez.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
      if (response.ok) {
        const text = await response.text();
        return text.trim() ? (JSON.parse(text) as CrtShEntry[]) : [];
      }
      lastError = new Error(`crt.sh respondió ${response.status}`);
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('No se pudo consultar crt.sh');
}

/** Resuelve (A/AAAA) los nombres con concurrencia limitada para ver cuáles siguen activos en el DNS. */
export async function resolveNames(
  names: string[],
  onResult: (name: string, ips: string[]) => void,
  concurrency = 8,
): Promise<void> {
  const queue = [...names];
  const worker = async () => {
    while (queue.length) {
      const name = queue.shift()!;
      try {
        const [a, aaaa] = await Promise.all([dnsQuery(name, 'A'), dnsQuery(name, 'AAAA')]);
        onResult(name, [...a.answers, ...aaaa.answers].map((x) => x.data));
      } catch {
        onResult(name, []);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, names.length) }, worker));
}

export function toCsv(result: CtResult): string {
  const rows = result.subdomains.map((s) =>
    [
      s.wildcard ? `*.${s.name}` : s.name,
      s.certificates,
      s.firstSeen.slice(0, 10),
      s.lastSeen.slice(0, 10),
      s.active ? 'si' : 'no',
      s.resolves === undefined ? '' : s.resolves ? 'si' : 'no',
      `"${(s.ips ?? []).join(' ')}"`,
      `"${s.issuers.join('; ').replace(/"/g, '""')}"`,
    ].join(','),
  );
  return ['subdominio,certificados,primer_certificado,ultimo_vencimiento,vigente,resuelve,ips,emisores', ...rows].join('\n');
}
