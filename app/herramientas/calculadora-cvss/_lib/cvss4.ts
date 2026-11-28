/**
 * CVSS v4.0 (https://www.first.org/cvss/v4-0/specification-document). Las
 * métricas y textos son propios; el puntaje lo calcula `ae-cvss-calculator`,
 * que implementa la tabla oficial de macrovectores y la interpolación de FIRST.
 */
import * as cvssLib from 'ae-cvss-calculator';

import type { MetricDef, MetricOption, Vector } from './cvss';

export type GroupV4 = 'base' | 'amenaza' | 'ambiental' | 'suplementaria';

export interface MetricDefV4 extends Omit<MetricDef, 'group'> {
  group: GroupV4;
}

// El paquete es UMD: en Node (pruebas) sus clases llegan dentro de `default`; con el bundler, como exportaciones con nombre.
const { Cvss4P0 } = ((cvssLib as unknown as { default?: typeof cvssLib }).default ?? cvssLib) as typeof cvssLib;

const X: MetricOption = { value: 'X', label: 'No definido', description: 'No se considera (se usa el valor por defecto).' };

const CIA = (system: 'vulnerable' | 'siguientes', what: 'C' | 'I' | 'A'): MetricOption[] => {
  const noun = { C: 'confidencialidad', I: 'integridad', A: 'disponibilidad' }[what];
  const target = system === 'vulnerable' ? 'del sistema vulnerable' : 'de otros sistemas que dependen de él';
  return [
    { value: 'H', label: 'Alta', description: `Pérdida total o grave de ${noun} ${target}.` },
    { value: 'L', label: 'Baja', description: `Pérdida parcial o limitada de ${noun} ${target}.` },
    { value: 'N', label: 'Ninguna', description: `Sin impacto en la ${noun} ${target}.` },
  ];
};

const BASE: MetricDefV4[] = [
  {
    key: 'AV',
    name: 'Vector de ataque',
    description: 'Desde dónde puede explotarse.',
    group: 'base',
    options: [
      { value: 'N', label: 'Red', description: 'Por Internet o cualquier red, a distancia.' },
      { value: 'A', label: 'Adyacente', description: 'Desde la misma red local, Bluetooth o segmento.' },
      { value: 'L', label: 'Local', description: 'Con acceso local al equipo o engañando al usuario para abrir un archivo.' },
      { value: 'P', label: 'Físico', description: 'Hay que tocar el dispositivo.' },
    ],
  },
  {
    key: 'AC',
    name: 'Complejidad del ataque',
    description: 'Si el atacante debe superar protecciones (ASLR, criptografía…).',
    group: 'base',
    options: [
      { value: 'L', label: 'Baja', description: 'No hay que evadir protecciones específicas.' },
      { value: 'H', label: 'Alta', description: 'Hay que evadir defensas o conseguir secretos del objetivo.' },
    ],
  },
  {
    key: 'AT',
    name: 'Requisitos del ataque',
    description: 'Condiciones del entorno necesarias para el ataque.',
    group: 'base',
    options: [
      { value: 'N', label: 'Ninguno', description: 'Funciona en cualquier despliegue.' },
      { value: 'P', label: 'Presentes', description: 'Requiere una configuración concreta o ganar una condición de carrera.' },
    ],
  },
  {
    key: 'PR',
    name: 'Privilegios requeridos',
    description: 'Acceso que necesita el atacante antes del ataque.',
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
    description: 'Si otra persona tiene que participar.',
    group: 'base',
    options: [
      { value: 'N', label: 'Ninguna', description: 'El atacante lo logra solo.' },
      { value: 'P', label: 'Pasiva', description: 'La víctima solo tiene que hacer algo normal, como ver una página.' },
      { value: 'A', label: 'Activa', description: 'La víctima debe hacer algo deliberado: abrir un archivo, aceptar una alerta.' },
    ],
  },
  { key: 'VC', name: 'Confidencialidad (sistema vulnerable)', description: 'Qué puede leer el atacante.', group: 'base', options: CIA('vulnerable', 'C') },
  { key: 'VI', name: 'Integridad (sistema vulnerable)', description: 'Qué puede modificar.', group: 'base', options: CIA('vulnerable', 'I') },
  { key: 'VA', name: 'Disponibilidad (sistema vulnerable)', description: 'Qué puede interrumpir.', group: 'base', options: CIA('vulnerable', 'A') },
  { key: 'SC', name: 'Confidencialidad (sistemas siguientes)', description: 'Impacto en otros sistemas.', group: 'base', options: CIA('siguientes', 'C') },
  { key: 'SI', name: 'Integridad (sistemas siguientes)', description: 'Impacto en otros sistemas.', group: 'base', options: CIA('siguientes', 'I') },
  { key: 'SA', name: 'Disponibilidad (sistemas siguientes)', description: 'Impacto en otros sistemas.', group: 'base', options: CIA('siguientes', 'A') },
];

const THREAT: MetricDefV4[] = [
  {
    key: 'E',
    name: 'Madurez del exploit',
    description: 'Si se está atacando o hay código público.',
    group: 'amenaza',
    options: [
      X,
      { value: 'A', label: 'Atacada', description: 'Hay ataques reales o herramientas de explotación públicas.' },
      { value: 'P', label: 'Prueba de concepto', description: 'Hay una prueba de concepto pública, sin ataques conocidos.' },
      { value: 'U', label: 'No reportada', description: 'No se conoce exploit ni ataques.' },
    ],
  },
];

const REQUIREMENT = (key: string, noun: string): MetricDefV4 => ({
  key,
  name: `Requisito de ${noun}`,
  description: `Importancia de la ${noun} del activo para tu organización.`,
  group: 'ambiental',
  options: [
    X,
    { value: 'H', label: 'Alto', description: 'Su pérdida tendría un efecto catastrófico.' },
    { value: 'M', label: 'Medio', description: 'Su pérdida tendría un efecto serio.' },
    { value: 'L', label: 'Bajo', description: 'Su pérdida tendría un efecto limitado.' },
  ],
});

const SAFETY: MetricOption = {
  value: 'S',
  label: 'Seguridad física',
  description: 'Puede causar daño a personas (dispositivos médicos, industriales, vehículos).',
};

const ENVIRONMENTAL: MetricDefV4[] = [
  REQUIREMENT('CR', 'confidencialidad'),
  REQUIREMENT('IR', 'integridad'),
  REQUIREMENT('AR', 'disponibilidad'),
  ...BASE.map<MetricDefV4>((m) => ({
    ...m,
    key: `M${m.key}`,
    name: `${m.name} (modificado)`,
    description: `Ajusta "${m.name.toLowerCase()}" a tu entorno.`,
    group: 'ambiental',
    options: [X, ...(m.key === 'SI' || m.key === 'SA' ? [SAFETY] : []), ...m.options],
  })),
];

const SUPPLEMENTAL: MetricDefV4[] = [
  {
    key: 'S',
    name: 'Seguridad física (Safety)',
    description: 'Si la explotación puede dañar a personas.',
    group: 'suplementaria',
    options: [X, { value: 'N', label: 'Despreciable', description: 'Sin riesgo para personas.' }, { value: 'P', label: 'Presente', description: 'Puede causar daño físico.' }],
  },
  {
    key: 'AU',
    name: 'Automatizable',
    description: 'Si un atacante puede automatizar todo el ataque (gusanos).',
    group: 'suplementaria',
    options: [X, { value: 'N', label: 'No', description: 'Algún paso requiere intervención.' }, { value: 'Y', label: 'Sí', description: 'Se puede automatizar de principio a fin.' }],
  },
  {
    key: 'R',
    name: 'Recuperación',
    description: 'Cómo se recupera el sistema tras el ataque.',
    group: 'suplementaria',
    options: [
      X,
      { value: 'A', label: 'Automática', description: 'Se recupera solo.' },
      { value: 'U', label: 'Por el usuario', description: 'Requiere intervención manual.' },
      { value: 'I', label: 'Irrecuperable', description: 'El daño es permanente.' },
    ],
  },
  {
    key: 'V',
    name: 'Densidad de valor',
    description: 'Cuántos recursos obtiene el atacante con un solo ataque.',
    group: 'suplementaria',
    options: [X, { value: 'D', label: 'Difusa', description: 'Recursos limitados (un equipo de usuario).' }, { value: 'C', label: 'Concentrada', description: 'Muchos recursos (un servidor central).' }],
  },
  {
    key: 'RE',
    name: 'Esfuerzo de respuesta',
    description: 'Cuánto cuesta responder o mitigar.',
    group: 'suplementaria',
    options: [
      X,
      { value: 'L', label: 'Bajo', description: 'Mitigación simple.' },
      { value: 'M', label: 'Moderado', description: 'Requiere algo de esfuerzo.' },
      { value: 'H', label: 'Alto', description: 'Requiere un esfuerzo importante.' },
    ],
  },
  {
    key: 'U',
    name: 'Urgencia del proveedor',
    description: 'Urgencia que indica el fabricante.',
    group: 'suplementaria',
    options: [
      X,
      { value: 'Clear', label: 'Clara', description: 'Informativa, baja urgencia.' },
      { value: 'Green', label: 'Verde', description: 'Urgencia reducida.' },
      { value: 'Amber', label: 'Ámbar', description: 'Urgencia moderada.' },
      { value: 'Red', label: 'Roja', description: 'Máxima urgencia.' },
    ],
  },
];

export const METRICS_V4: MetricDefV4[] = [...BASE, ...THREAT, ...ENVIRONMENTAL, ...SUPPLEMENTAL];

export const DEFAULT_V4: Vector = Object.fromEntries(
  METRICS_V4.map((m) => [m.key, m.group === 'base' ? m.options[0].value : 'X']),
);

export function toVectorStringV4(v: Vector): string {
  const parts = METRICS_V4.filter((d) => d.group === 'base' || (v[d.key] ?? 'X') !== 'X').map((d) => `${d.key}:${v[d.key] ?? DEFAULT_V4[d.key]}`);
  return `CVSS:4.0/${parts.join('/')}`;
}

export function validateV4(vector: Vector): Vector {
  for (const [key, value] of Object.entries(vector)) {
    const def = METRICS_V4.find((d) => d.key === key);
    if (!def) throw new Error(`Métrica desconocida en CVSS 4.0: ${key}.`);
    // Los valores de "U" (Clear, Green…) se escriben con mayúscula inicial.
    if (!def.options.some((o) => o.value.toUpperCase() === value.toUpperCase())) {
      throw new Error(`Valor inválido para ${key}: ${value}.`);
    }
  }
  const missing = BASE.map((d) => d.key).filter((k) => !(k in vector));
  if (missing.length) throw new Error(`Faltan métricas base de CVSS 4.0: ${missing.join(', ')}.`);
  const normalized = Object.fromEntries(
    Object.entries(vector).map(([k, v]) => [k, METRICS_V4.find((d) => d.key === k)!.options.find((o) => o.value.toUpperCase() === v.toUpperCase())!.value]),
  );
  return { ...DEFAULT_V4, ...normalized };
}

export interface CvssV4Scores {
  /** Puntaje final con todas las métricas indicadas. */
  score: number;
  /** Solo métricas base (CVSS-B). */
  base: number;
  /** Nomenclatura oficial del puntaje final: CVSS-B, CVSS-BT, CVSS-BE o CVSS-BTE. */
  nomenclature: 'CVSS-B' | 'CVSS-BT' | 'CVSS-BE' | 'CVSS-BTE';
  hasThreat: boolean;
  hasEnvironmental: boolean;
}

export function calculateV4(v: Vector): CvssV4Scores {
  const result = new Cvss4P0(toVectorStringV4(v)).calculateScores();
  const hasThreat = (v.E ?? 'X') !== 'X';
  const hasEnvironmental = METRICS_V4.some((d) => d.group === 'ambiental' && (v[d.key] ?? 'X') !== 'X');
  const nomenclature = hasThreat ? (hasEnvironmental ? 'CVSS-BTE' : 'CVSS-BT') : hasEnvironmental ? 'CVSS-BE' : 'CVSS-B';
  return {
    score: result.overall,
    base: result.baseMetricsOnly ?? result.overall,
    nomenclature,
    hasThreat,
    hasEnvironmental,
  };
}

export const PRESETS_V4: { label: string; vector: string }[] = [
  { label: 'Ejecución remota sin autenticación', vector: 'CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N' },
  { label: 'XSS reflejado', vector: 'CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:A/VC:N/VI:N/VA:N/SC:L/SI:L/SA:N' },
  { label: 'Escalada local de privilegios', vector: 'CVSS:4.0/AV:L/AC:L/AT:N/PR:L/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N' },
  { label: 'Explotada activamente', vector: 'CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/E:A' },
];
