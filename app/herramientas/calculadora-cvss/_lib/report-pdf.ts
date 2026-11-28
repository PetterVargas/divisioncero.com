import { PdfReport } from '@/lib/herramientas/pdf-layout';

import type { MetricDef, Vector } from './cvss';

export interface CvssReportInput {
  version: '3.1' | '4.0';
  title: string;
  vectorString: string;
  /** Filas de puntaje ya formateadas, p. ej. ["Puntaje base", "9.8 (Crítica)"]. */
  scores: [string, string][];
  vector: Vector;
  groups: { label: string; defs: Pick<MetricDef, 'key' | 'name' | 'options'>[] }[];
}

const SPEC_URL = {
  '3.1': 'https://www.first.org/cvss/v3.1/specification-document',
  '4.0': 'https://www.first.org/cvss/v4-0/specification-document',
};

export function buildCvssReportPdf(input: CvssReportInput): ArrayBuffer {
  const report = new PdfReport(`Reporte de puntuación CVSS ${input.version}`, 60);

  report.section('Resultado');
  if (input.title) report.row('Vulnerabilidad', input.title);
  report.row('Vector', input.vectorString, { mono: true });
  for (const [label, value] of input.scores) report.row(label, value);

  for (const group of input.groups) {
    const defs = group.defs.filter((d) => (input.vector[d.key] ?? 'X') !== 'X');
    if (!defs.length) continue;
    report.section(group.label);
    for (const def of defs) {
      const option = def.options.find((o) => o.value === input.vector[def.key]);
      report.row(`${def.name} (${def.key})`, option ? `${option.label}: ${option.description}` : input.vector[def.key]);
    }
  }

  report.y += 4;
  report.paragraph(
    `Puntaje calculado en el navegador según la especificación CVSS v${input.version} de FIRST (${SPEC_URL[input.version]}). ` +
      'CVSS mide la gravedad técnica, no el riesgo: combínalo con la exposición real del activo y su importancia para el negocio.',
    8.5,
  );
  return report.output();
}
