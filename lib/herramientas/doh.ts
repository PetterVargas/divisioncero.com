/**
 * Consultas DNS desde el navegador con DNS sobre HTTPS (formato JSON). Usa
 * Cloudflare y, si falla, Google; ambos permiten CORS, así que no hace falta
 * pasar por un servidor propio. Solo se envía el nombre consultado.
 */

export type DnsType = 'A' | 'AAAA' | 'MX' | 'TXT' | 'NS' | 'CNAME';

const TYPE_CODES: Record<DnsType, number> = { A: 1, NS: 2, CNAME: 5, MX: 15, TXT: 16, AAAA: 28 };

export interface DnsAnswer {
  name: string;
  type: number;
  data: string;
}

export interface DnsResult {
  /** 0 = NOERROR, 3 = NXDOMAIN; ver RFC 1035. */
  status: number;
  /** El resolutor validó la respuesta con DNSSEC. */
  authenticated: boolean;
  answers: DnsAnswer[];
}

const PROVIDERS = [
  (name: string, type: DnsType) =>
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`,
  (name: string, type: DnsType) => `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`,
];

interface DohJson {
  Status: number;
  AD?: boolean;
  Answer?: DnsAnswer[];
}

export async function dnsQuery(name: string, type: DnsType, timeoutMs = 8000): Promise<DnsResult> {
  let lastError: unknown = null;
  for (const url of PROVIDERS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url(name, type), {
        headers: { Accept: 'application/dns-json' },
        signal: controller.signal,
      });
      if (!response.ok) {
        lastError = new Error(`HTTP ${response.status}`);
        continue;
      }
      const data: DohJson = await response.json();
      // SERVFAIL (2): se prueba el siguiente resolutor.
      if (data.Status === 2) {
        lastError = new Error('SERVFAIL');
        continue;
      }
      return {
        status: data.Status,
        authenticated: Boolean(data.AD),
        answers: (data.Answer ?? []).filter((a) => a.type === TYPE_CODES[type]),
      };
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('La consulta DNS falló');
}

/**
 * Texto de un registro TXT: une las cadenas entre comillas en que se parte
 * (`"v=spf1 include:a" " -all"`) y quita los escapes.
 */
export function txtValue(data: string): string {
  const chunks = [...data.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
  const joined = chunks.length ? chunks.join('') : data;
  return joined.replace(/\\(\d{3})/g, (_, code: string) => String.fromCharCode(Number(code))).replace(/\\(.)/g, '$1');
}

export async function txtRecords(name: string): Promise<{ records: string[]; authenticated: boolean; status: number }> {
  const result = await dnsQuery(name, 'TXT');
  return { records: result.answers.map((a) => txtValue(a.data)), authenticated: result.authenticated, status: result.status };
}
