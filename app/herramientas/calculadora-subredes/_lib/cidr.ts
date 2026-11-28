/**
 * Cálculo de subredes IPv4 e IPv6 con BigInt: información de una red CIDR,
 * división en subredes, conversión de rangos a CIDR y pertenencia de una IP.
 */
import { isPrivateOrReservedIp } from '../../whois-ip-y-dominio/_lib/whois';

export type IpVersion = 4 | 6;

export interface Ip {
  version: IpVersion;
  value: bigint;
}

export interface Network {
  version: IpVersion;
  /** Dirección de red (ya alineada al prefijo). */
  network: bigint;
  prefix: number;
}

const BITS: Record<IpVersion, number> = { 4: 32, 6: 128 };
const MAX: Record<IpVersion, bigint> = { 4: (1n << 32n) - 1n, 6: (1n << 128n) - 1n };

function parseIpv4(text: string): bigint | null {
  const parts = text.split('.');
  if (parts.length !== 4) return null;
  let value = 0n;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part) || Number(part) > 255 || (part.length > 1 && part.startsWith('0'))) return null;
    value = (value << 8n) | BigInt(part);
  }
  return value;
}

function parseIpv6(text: string): bigint | null {
  let input = text.toLowerCase().split('%')[0];
  // IPv4 incrustada al final: ::ffff:192.0.2.1
  const v4 = input.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const value = parseIpv4(v4[1]);
    if (value === null) return null;
    input = input.slice(0, -v4[1].length) + `${((value >> 16n) & 0xffffn).toString(16)}:${(value & 0xffffn).toString(16)}`;
  }
  if ((input.match(/::/g) ?? []).length > 1) return null;
  const [head, tail] = input.includes('::') ? input.split('::') : [input, null];
  const headParts = head ? head.split(':') : [];
  const tailParts = tail ? tail.split(':') : [];
  const missing = 8 - headParts.length - tailParts.length;
  if (tail === null ? headParts.length !== 8 : missing < 1) return null;
  const groups = [...headParts, ...Array<string>(tail === null ? 0 : missing).fill('0'), ...tailParts];
  let value = 0n;
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
    value = (value << 16n) | BigInt(parseInt(group, 16));
  }
  return value;
}

export function parseIp(text: string): Ip | null {
  const t = text.trim().replace(/^\[|\]$/g, '');
  if (t.includes(':')) {
    const value = parseIpv6(t);
    return value === null ? null : { version: 6, value };
  }
  const value = parseIpv4(t);
  return value === null ? null : { version: 4, value };
}

export function formatIp(version: IpVersion, value: bigint): string {
  if (version === 4) {
    return [24n, 16n, 8n, 0n].map((shift) => ((value >> shift) & 0xffn).toString()).join('.');
  }
  const groups = Array.from({ length: 8 }, (_, i) => Number((value >> BigInt((7 - i) * 16)) & 0xffffn));
  // Comprime la secuencia de ceros más larga (de al menos 2 grupos) con "::" (RFC 5952).
  let bestStart = -1;
  let bestLen = 0;
  for (let i = 0; i < 8; ) {
    if (groups[i] !== 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < 8 && groups[j] === 0) j++;
    if (j - i > bestLen && j - i >= 2) {
      bestStart = i;
      bestLen = j - i;
    }
    i = j;
  }
  const hex = groups.map((g) => g.toString(16));
  if (bestStart < 0) return hex.join(':');
  return `${hex.slice(0, bestStart).join(':')}::${hex.slice(bestStart + bestLen).join(':')}`;
}

export function expandIpv6(value: bigint): string {
  return Array.from({ length: 8 }, (_, i) => ((value >> BigInt((7 - i) * 16)) & 0xffffn).toString(16).padStart(4, '0')).join(':');
}

function maskOf(version: IpVersion, prefix: number): bigint {
  const bits = BITS[version];
  return prefix === 0 ? 0n : (MAX[version] >> BigInt(bits - prefix)) << BigInt(bits - prefix);
}

function prefixFromMask(mask: bigint): number | null {
  const bin = mask.toString(2).padStart(32, '0');
  return /^1*0*$/.test(bin) ? bin.indexOf('0') === -1 ? 32 : bin.indexOf('0') : null;
}

export function makeNetwork(ip: Ip, prefix: number): Network {
  return { version: ip.version, network: ip.value & maskOf(ip.version, prefix), prefix };
}

/**
 * Acepta "192.168.1.10/24", "192.168.1.0 255.255.255.0", "10.0.0.1/255.0.0.0",
 * "2001:db8::/32" o una IP sola (/32 o /128).
 */
export function parseNetwork(text: string): { ip: Ip; net: Network } {
  const t = text.trim();
  const [addr, rest] = t.includes('/') ? t.split('/') : t.split(/\s+/);
  const ip = parseIp(addr ?? '');
  if (!ip) throw new Error(`"${addr}" no es una dirección IP válida.`);
  let prefix = BITS[ip.version];
  if (rest !== undefined && rest !== '') {
    if (/^\d{1,3}$/.test(rest)) {
      prefix = Number(rest);
      if (prefix > BITS[ip.version]) throw new Error(`El prefijo debe estar entre 0 y ${BITS[ip.version]}.`);
    } else if (ip.version === 4) {
      const mask = parseIpv4(rest);
      const p = mask === null ? null : prefixFromMask(mask);
      if (p === null) throw new Error(`"${rest}" no es una máscara válida (debe ser 1s seguidos de 0s, como 255.255.255.0).`);
      prefix = p;
    } else {
      throw new Error('En IPv6 indica el prefijo con /, por ejemplo 2001:db8::/48.');
    }
  }
  return { ip, net: makeNetwork(ip, prefix) };
}

export interface NetworkInfo {
  version: IpVersion;
  cidr: string;
  address: string;
  network: string;
  lastAddress: string;
  broadcast: string | null;
  firstHost: string;
  lastHost: string;
  netmask: string | null;
  wildcard: string | null;
  prefix: number;
  totalAddresses: bigint;
  usableHosts: bigint;
  type: string;
  binaryMask: string | null;
  expanded: string | null;
}

function addressType(ip: Ip): string {
  const text = formatIp(ip.version, ip.value);
  if (ip.version === 4) {
    const a = Number(ip.value >> 24n);
    const b = Number((ip.value >> 16n) & 0xffn);
    if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return 'Privada (RFC 1918)';
    if (a === 127) return 'Loopback';
    if (a === 100 && b >= 64 && b <= 127) return 'CGNAT (RFC 6598)';
    if (a === 169 && b === 254) return 'Enlace local (APIPA)';
    if (a >= 224 && a <= 239) return 'Multicast';
    if (a >= 240) return 'Reservada';
    if (a === 0) return 'Esta red (0.0.0.0/8)';
    if ((a === 192 && b === 0) || (a === 198 && (b === 51 || b === 18 || b === 19)) || (a === 203 && b === 0)) {
      return 'Documentación o pruebas';
    }
    return 'Pública';
  }
  if (ip.value === 1n) return 'Loopback (::1)';
  if (ip.value >> 96n === 0xffffn) return 'IPv4 mapeada';
  if (ip.value >> 96n === 0x20010db8n) return 'Documentación (2001:db8::/32)';
  if (isPrivateOrReservedIp(text)) {
    return ip.value >> 121n === 0x7en ? 'Local única (ULA, fc00::/7)' : ip.value >> 118n === 0x3fan ? 'Enlace local (fe80::/10)' : 'Reservada';
  }
  if (ip.value >> 120n === 0xffn) return 'Multicast';
  return 'Pública (unicast global)';
}

export function networkInfo(ip: Ip, net: Network): NetworkInfo {
  const bits = BITS[net.version];
  const size = 1n << BigInt(bits - net.prefix);
  const last = net.network + size - 1n;
  const mask = maskOf(net.version, net.prefix);
  const v4 = net.version === 4;
  // En IPv4 se restan la red y el broadcast, salvo en /31 (enlaces punto a punto, RFC 3021) y /32.
  const reserved = v4 && net.prefix <= 30;
  return {
    version: net.version,
    cidr: `${formatIp(net.version, net.network)}/${net.prefix}`,
    address: formatIp(ip.version, ip.value),
    network: formatIp(net.version, net.network),
    lastAddress: formatIp(net.version, last),
    broadcast: v4 && net.prefix <= 30 ? formatIp(4, last) : null,
    firstHost: formatIp(net.version, reserved ? net.network + 1n : net.network),
    lastHost: formatIp(net.version, reserved ? last - 1n : last),
    netmask: v4 ? formatIp(4, mask) : null,
    wildcard: v4 ? formatIp(4, ~mask & MAX[4]) : null,
    prefix: net.prefix,
    totalAddresses: size,
    usableHosts: reserved ? size - 2n : size,
    type: addressType(ip),
    binaryMask: v4 ? mask.toString(2).padStart(32, '0').match(/.{8}/g)!.join('.') : null,
    expanded: v4 ? null : expandIpv6(ip.value),
  };
}

export function splitNetwork(net: Network, newPrefix: number, limit = 1024): { subnets: Network[]; total: bigint } {
  const bits = BITS[net.version];
  if (newPrefix < net.prefix || newPrefix > bits) {
    throw new Error(`El nuevo prefijo debe estar entre /${net.prefix} y /${bits}.`);
  }
  const total = 1n << BigInt(newPrefix - net.prefix);
  const step = 1n << BigInt(bits - newPrefix);
  const count = total < BigInt(limit) ? Number(total) : limit;
  const subnets = Array.from({ length: count }, (_, i) => ({
    version: net.version,
    network: net.network + BigInt(i) * step,
    prefix: newPrefix,
  }));
  return { subnets, total };
}

/** Menor lista de bloques CIDR que cubre exactamente el rango [inicio, fin]. */
export function rangeToCidrs(start: Ip, end: Ip): Network[] {
  if (start.version !== end.version) throw new Error('Las dos IPs deben ser de la misma versión.');
  if (start.value > end.value) throw new Error('La IP inicial debe ser menor o igual a la final.');
  const bits = BITS[start.version];
  const result: Network[] = [];
  let current = start.value;
  while (current <= end.value) {
    let size = bits;
    // Bloque más grande alineado en `current` que no se pase del final.
    while (size > 0) {
      const candidate = size - 1;
      const blockSize = 1n << BigInt(bits - candidate);
      if ((current & (blockSize - 1n)) !== 0n || current + blockSize - 1n > end.value) break;
      size = candidate;
    }
    result.push({ version: start.version, network: current, prefix: size });
    current += 1n << BigInt(bits - size);
    if (result.length > 512) throw new Error('El rango produce demasiados bloques.');
  }
  return result;
}

export function contains(net: Network, ip: Ip): boolean {
  return net.version === ip.version && (ip.value & maskOf(ip.version, net.prefix)) === net.network;
}

export function formatNetwork(net: Network): string {
  return `${formatIp(net.version, net.network)}/${net.prefix}`;
}

/** 4294967296 → "4.294.967.296"; los valores enormes de IPv6 como potencia de 2. */
export function formatCount(n: bigint): string {
  if (n > 10n ** 15n) {
    const exp = n.toString(2).length - 1;
    return 1n << BigInt(exp) === n ? `2^${exp}` : n.toLocaleString('es-CO');
  }
  return n.toLocaleString('es-CO');
}
