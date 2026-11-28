/**
 * Calculadora CVSS v3.1 (y vectores v3.0) según la especificación de FIRST:
 * https://www.first.org/cvss/v3.1/specification-document — puntajes base,
 * temporal y ambiental. CVSS 4.0 está en `cvss4.ts`.
 */

export type Severity = 'Ninguna' | 'Baja' | 'Media' | 'Alta' | 'Crítica';

export interface MetricOption {
  value: string;
  label: string;
  description: string;
}

export interface MetricDef {
  key: string;
  name: string;
  description: string;
  group: 'base' | 'temporal' | 'ambiental';
  options: MetricOption[];
}

const X: MetricOption = { value: 'X', label: 'No definido', description: 'Se usa el valor base / no afecta el puntaje.' };

const BASE_METRICS: MetricDef[] = [
  {
    key: 'AV',
    name: 'Vector de ataque',
    description: 'Desde dónde puede explotarse la vulnerabilidad.',
    group: 'base',
    options: [
      { value: 'N', label: 'Red', description: 'Por Internet o cualquier red, a distancia.' },
      { value: 'A', label: 'Red adyacente', description: 'Desde la misma red local, Bluetooth o segmento.' },
      { value: 'L', label: 'Local', description: 'Con acceso al equipo (sesión local, SSH) o engañando al usuario para abrir un archivo.' },
      { value: 'P', label: 'Físico', description: 'Hay que tocar el dispositivo.' },
    ],
  },
  {
    key: 'AC',
    name: 'Complejidad del ataque',
    description: 'Condiciones fuera del control del atacante.',
    group: 'base',
    options: [
      { value: 'L', label: 'Baja', description: 'Funciona siempre, sin condiciones especiales.' },
      { value: 'H', label: 'Alta', description: 'Requiere preparar el entorno, ganar una condición de carrera o información previa.' },
    ],
  },
  {
    key: 'PR',
    name: 'Privilegios requeridos',
    description: 'Qué nivel de acceso necesita el atacante antes del ataque.',
    group: 'base',
    options: [
      { value: 'N', label: 'Ninguno', description: 'No necesita cuenta.' },
      { value: 'L', label: 'Bajos', description: 'Una cuenta de usuario normal.' },
      { value: 'H', label: 'Altos', description: 'Una cuenta de administrador.' },
    ],
  },
  {
    key: 'UI',
    name: 'Interacción del usuario',
    description: 'Si otra persona tiene que hacer algo para que funcione.',
    group: 'base',
    options: [
      { value: 'N', label: 'Ninguna', description: 'El atacante lo logra solo.' },
      { value: 'R', label: 'Requerida', description: 'La víctima debe hacer clic, abrir un archivo o visitar una página.' },
    ],
  },
  {
    key: 'S',
    name: 'Alcance',
    description: 'Si el impacto sale del componente vulnerable hacia otros.',
    group: 'base',
    options: [
      { value: 'U', label: 'Sin cambio', description: 'Solo afecta al componente vulnerable.' },
      { value: 'C', label: 'Cambiado', description: 'Afecta a otros componentes (p. ej. escapar de una máquina virtual o XSS en el navegador).' },
    ],
  },
  ...(['C', 'I', 'A'] as const).map<MetricDef>((key) => ({
    key,
    name: { C: 'Confidencialidad', I: 'Integridad', A: 'Disponibilidad' }[key],
    description: {
      C: 'Cuánta información puede leer el atacante.',
      I: 'Cuánto puede modificar el atacante.',
      A: 'Cuánto puede interrumpir el servicio.',
    }[key],
    group: 'base',
    options: [
      { value: 'H', label: 'Alto', description: 'Pérdida total o de datos críticos.' },
      { value: 'L', label: 'Bajo', description: 'Pérdida parcial o limitada.' },
      { value: 'N', label: 'Ninguno', description: 'Sin impacto.' },
    ],
  })),
];

const TEMPORAL_METRICS: MetricDef[] = [
  {
    key: 'E',
    name: 'Madurez del exploit',
    description: 'Qué tan disponible está un exploit.',
    group: 'temporal',
    options: [
      X,
      { value: 'H', label: 'Alta', description: 'Exploit automático o usado activamente.' },
      { value: 'F', label: 'Funcional', description: 'Hay un exploit que funciona.' },
      { value: 'P', label: 'Prueba de concepto', description: 'Hay una prueba de concepto, no práctica.' },
      { value: 'U', label: 'No probado', description: 'No hay exploit conocido.' },
    ],
  },
  {
    key: 'RL',
    name: 'Nivel de remediación',
    description: 'Si existe una solución.',
    group: 'temporal',
    options: [
      X,
      { value: 'U', label: 'No disponible', description: 'No hay solución.' },
      { value: 'W', label: 'Alternativa', description: 'Hay una mitigación no oficial.' },
      { value: 'T', label: 'Temporal', description: 'Hay una solución oficial temporal.' },
      { value: 'O', label: 'Oficial', description: 'Hay un parche oficial.' },
    ],
  },
  {
    key: 'RC',
    name: 'Confianza del reporte',
    description: 'Qué tan confirmada está la vulnerabilidad.',
    group: 'temporal',
    options: [
      X,
      { value: 'C', label: 'Confirmada', description: 'Confirmada por el fabricante o reproducida.' },
      { value: 'R', label: 'Razonable', description: 'Hay evidencia técnica sólida.' },
      { value: 'U', label: 'Desconocida', description: 'Solo hay reportes sin confirmar.' },
    ],
  },
];

const REQUIREMENT = (key: string, name: string): MetricDef => ({
  key,
  name,
  description: `Importancia de la ${name.toLowerCase().replace('requisito de ', '')} del activo para tu organización.`,
  group: 'ambiental',
  options: [
    X,
    { value: 'H', label: 'Alto', description: 'Su pérdida tendría un efecto catastrófico.' },
    { value: 'M', label: 'Medio', description: 'Su pérdida tendría un efecto serio.' },
    { value: 'L', label: 'Bajo', description: 'Su pérdida tendría un efecto limitado.' },
  ],
});

const ENVIRONMENTAL_METRICS: MetricDef[] = [
  REQUIREMENT('CR', 'Requisito de confidencialidad'),
  REQUIREMENT('IR', 'Requisito de integridad'),
  REQUIREMENT('AR', 'Requisito de disponibilidad'),
  ...BASE_METRICS.map<MetricDef>((m) => ({
    ...m,
    key: `M${m.key}`,
    name: `${m.name} (modificado)`,
    description: `Ajusta "${m.name.toLowerCase()}" a tu entorno (p. ej. si el equipo no está expuesto a Internet).`,
    group: 'ambiental',
    options: [X, ...m.options],
  })),
];

export const METRICS: MetricDef[] = [...BASE_METRICS, ...TEMPORAL_METRICS, ...ENVIRONMENTAL_METRICS];
export const BASE_KEYS = BASE_METRICS.map((m) => m.key);

export type Vector = Record<string, string>;

export const DEFAULT_VECTOR: Vector = Object.fromEntries(
  METRICS.map((m) => [m.key, m.group === 'base' ? m.options[0].value : 'X']),
);

const W = {
  AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 },
  AC: { L: 0.77, H: 0.44 },
  UI: { N: 0.85, R: 0.62 },
  CIA: { H: 0.56, L: 0.22, N: 0 },
  E: { X: 1, H: 1, F: 0.97, P: 0.94, U: 0.91 },
  RL: { X: 1, U: 1, W: 0.97, T: 0.96, O: 0.95 },
  RC: { X: 1, C: 1, R: 0.96, U: 0.92 },
  REQ: { X: 1, H: 1.5, M: 1, L: 0.5 },
} as const;

function prWeight(pr: string, scopeChanged: boolean): number {
  if (pr === 'N') return 0.85;
  if (pr === 'L') return scopeChanged ? 0.68 : 0.62;
  return scopeChanged ? 0.5 : 0.27;
}

/** Redondeo hacia arriba a un decimal de CVSS 3.1 (Apéndice A), sin errores de coma flotante. */
export function roundUp(value: number): number {
  const int = Math.round(value * 100000);
  return int % 10000 === 0 ? int / 100000 : (Math.floor(int / 10000) + 1) / 10;
}

/** Redondeo de CVSS 3.0 (sin la corrección de coma flotante de 3.1). */
function roundUp30(value: number): number {
  return Math.ceil(value * 10) / 10;
}

export function severityOf(score: number): Severity {
  if (score === 0) return 'Ninguna';
  if (score < 4) return 'Baja';
  if (score < 7) return 'Media';
  if (score < 9) return 'Alta';
  return 'Crítica';
}

export interface CvssScores {
  base: number;
  impact: number;
  exploitability: number;
  temporal: number;
  environmental: number;
  hasTemporal: boolean;
  hasEnvironmental: boolean;
}

export function calculate(v: Vector, version: '3.0' | '3.1' = '3.1'): CvssScores {
  const round = version === '3.0' ? roundUp30 : roundUp;
  const get = (k: string) => v[k] ?? DEFAULT_VECTOR[k];
  const scopeChanged = get('S') === 'C';

  const iss = 1 - (1 - W.CIA[get('C') as 'H']) * (1 - W.CIA[get('I') as 'H']) * (1 - W.CIA[get('A') as 'H']);
  const impact = scopeChanged ? 7.52 * (iss - 0.029) - 3.25 * (iss - 0.02) ** 15 : 6.42 * iss;
  const exploitability =
    8.22 * W.AV[get('AV') as 'N'] * W.AC[get('AC') as 'L'] * prWeight(get('PR'), scopeChanged) * W.UI[get('UI') as 'N'];
  const base =
    impact <= 0 ? 0 : scopeChanged ? round(Math.min(1.08 * (impact + exploitability), 10)) : round(Math.min(impact + exploitability, 10));

  const tm = W.E[get('E') as 'X'] * W.RL[get('RL') as 'X'] * W.RC[get('RC') as 'X'];
  const temporal = round(base * tm);

  // Las métricas modificadas "X" toman el valor base.
  const m = (k: string) => (get(`M${k}`) === 'X' ? get(k) : get(`M${k}`));
  const mScopeChanged = m('S') === 'C';
  const miss = Math.min(
    1 -
      (1 - W.REQ[get('CR') as 'X'] * W.CIA[m('C') as 'H']) *
        (1 - W.REQ[get('IR') as 'X'] * W.CIA[m('I') as 'H']) *
        (1 - W.REQ[get('AR') as 'X'] * W.CIA[m('A') as 'H']),
    0.915,
  );
  const mImpact = mScopeChanged
    ? 7.52 * (miss - 0.029) - 3.25 * (miss * (version === '3.0' ? 1 : 0.9731) - 0.02) ** (version === '3.0' ? 15 : 13)
    : 6.42 * miss;
  const mExploit = 8.22 * W.AV[m('AV') as 'N'] * W.AC[m('AC') as 'L'] * prWeight(m('PR'), mScopeChanged) * W.UI[m('UI') as 'N'];
  const environmental =
    mImpact <= 0
      ? 0
      : mScopeChanged
        ? round(round(Math.min(1.08 * (mImpact + mExploit), 10)) * tm)
        : round(round(Math.min(mImpact + mExploit, 10)) * tm);

  const hasTemporal = ['E', 'RL', 'RC'].some((k) => get(k) !== 'X');
  const hasEnvironmental = ENVIRONMENTAL_METRICS.some((d) => get(d.key) !== 'X');

  return {
    base,
    impact: Math.max(0, Math.round(impact * 10) / 10),
    exploitability: Math.round(exploitability * 10) / 10,
    temporal,
    environmental,
    hasTemporal,
    hasEnvironmental,
  };
}

export function toVectorString(v: Vector, version: '3.0' | '3.1' = '3.1'): string {
  const parts = METRICS.filter((d) => d.group === 'base' || v[d.key] !== 'X').map((d) => `${d.key}:${v[d.key] ?? DEFAULT_VECTOR[d.key]}`);
  return `CVSS:${version}/${parts.join('/')}`;
}

export interface ParsedVector {
  version: '3.0' | '3.1' | '4.0';
  vector: Vector;
}

export function parseVector(text: string): ParsedVector {
  const clean = text.trim().replace(/^\(|\)$/g, '');
  const match = clean.match(/^CVSS:(3\.0|3\.1|4\.0)\/(.+)$/i);
  if (!match) {
    if (/^AV:[NALP]\//.test(clean)) {
      if (/Au:/.test(clean)) throw new Error('Es un vector CVSS v2, que esta calculadora no admite.');
      return parseVector(`CVSS:3.1/${clean}`);
    }
    throw new Error('El vector debe empezar por "CVSS:3.1/", "CVSS:3.0/" o "CVSS:4.0/".');
  }
  const version = match[1] as ParsedVector['version'];
  const vector: Vector = {};
  for (const part of match[2].split('/')) {
    const [key, value] = part.split(':');
    if (!key || !value) throw new Error(`Parte inválida: "${part}".`);
    if (key in vector) throw new Error(`La métrica ${key} está repetida.`);
    vector[key] = value.toUpperCase();
  }
  if (version === '4.0') return { version, vector };

  for (const [key, value] of Object.entries(vector)) {
    const def = METRICS.find((d) => d.key === key);
    if (!def) throw new Error(`Métrica desconocida: ${key}.`);
    if (!def.options.some((o) => o.value === value)) throw new Error(`Valor inválido para ${key}: ${value}.`);
  }
  const missing = BASE_KEYS.filter((k) => !(k in vector));
  if (missing.length) throw new Error(`Faltan métricas base: ${missing.join(', ')}.`);
  return { version, vector: { ...DEFAULT_VECTOR, ...vector } };
}

export const SEVERITY_COLOR: Record<Severity, string> = {
  Ninguna: 'text-muted-foreground border-border',
  Baja: 'text-green-600 border-green-600',
  Media: 'text-yellow-600 border-yellow-600',
  Alta: 'text-orange-600 border-orange-600',
  Crítica: 'text-red-600 border-red-600',
};

export const PRESETS: { label: string; vector: string }[] = [
  { label: 'Ejecución remota sin autenticación', vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H' },
  { label: 'XSS reflejado', vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N' },
  { label: 'Inyección SQL autenticada', vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H' },
  { label: 'Escalada local de privilegios', vector: 'CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H' },
  { label: 'Denegación de servicio remota', vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H' },
];
