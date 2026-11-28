/**
 * Consulta de contraseñas filtradas con k-anonimato (Pwned Passwords de Have I
 * Been Pwned): la contraseña se convierte en SHA-1 en el navegador y solo se
 * envían los 5 primeros caracteres del hash. El servicio devuelve todos los
 * sufijos que empiezan así y la comparación se hace aquí.
 * Ver https://haveibeenpwned.com/API/v3#PwnedPasswords
 */

export const RANGE_API = 'https://api.pwnedpasswords.com/range/';

export async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

/** Busca el sufijo en la respuesta `SUFIJO:VECES` (las líneas de relleno traen 0). */
export function findSuffixCount(body: string, suffix: string): number {
  const target = suffix.toUpperCase();
  for (const line of body.split(/\r?\n/)) {
    const [hashSuffix, count] = line.trim().split(':');
    if (hashSuffix?.toUpperCase() === target) return Number(count) || 0;
  }
  return 0;
}

export interface PwnedResult {
  count: number;
  prefix: string;
  /** Cuántos sufijos reales devolvió el rango (sin el relleno). */
  rangeSize: number;
}

export async function checkPassword(password: string, signal?: AbortSignal): Promise<PwnedResult> {
  const hash = await sha1Hex(password);
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);
  const response = await fetch(`${RANGE_API}${prefix}`, {
    // El relleno agrega respuestas falsas para que el tamaño no revele el prefijo.
    headers: { 'Add-Padding': 'true' },
    signal,
  });
  if (!response.ok) throw new Error(`El servicio respondió con el código ${response.status}`);
  const body = await response.text();
  const rangeSize = body.split(/\r?\n/).filter((l) => l.trim() && !l.trim().endsWith(':0')).length;
  return { count: findSuffixCount(body, suffix), prefix, rangeSize };
}

export function formatCount(count: number): string {
  return count.toLocaleString('es-CO');
}
