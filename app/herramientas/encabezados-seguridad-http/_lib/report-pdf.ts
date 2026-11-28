import { PdfReport } from '@/lib/herramientas/pdf-layout';

import type { HeadersReport, HeadersResponse, Status } from './security-headers';

const STATUS_LABEL: Record<Status, string> = { ok: 'Correcto', warning: 'Mejorable', danger: 'Riesgo', info: 'Información' };

export function buildHeadersReportPdf(response: HeadersResponse, report: HeadersReport): ArrayBuffer {
  const pdf = new PdfReport('Reporte de encabezados de seguridad HTTP');

  pdf.section('Resultado');
  pdf.row('Sitio', response.requestedUrl, { mono: true });
  if (response.finalUrl !== response.requestedUrl) pdf.row('URL final', response.finalUrl, { mono: true });
  pdf.row('Nota', `${report.grade} (${report.score}/100)`);
  pdf.row('Código HTTP', String(response.status));
  pdf.row('Consultado', new Date(response.fetchedAt).toISOString().replace('T', ' ').slice(0, 19) + ' UTC');
  for (const hop of response.redirects) pdf.row(`Redirección ${hop.status}`, `${hop.url} → ${hop.location}`, { mono: true });

  pdf.section('Revisión');
  for (const check of report.checks) {
    const points = check.maxPoints ? ` (${check.points}/${check.maxPoints})` : '';
    const notes = check.notes.length ? ` ${check.notes.join(' ')}` : '';
    pdf.row(`${check.title}`, `${STATUS_LABEL[check.status]}${points}: ${check.summary}${notes}`);
  }

  if (report.leaks.length) {
    pdf.section('Información expuesta');
    for (const leak of report.leaks) pdf.row(leak.header, leak.value, { mono: true });
  }

  pdf.section('Encabezados recibidos');
  for (const [name, value] of response.headers) pdf.row(name, value, { mono: true });
  for (const cookie of response.setCookies) pdf.row('set-cookie', cookie.replace(/=([^;]{6})[^;]*/, '=$1…'), { mono: true });

  pdf.y += 4;
  pdf.paragraph(
    'Los encabezados se obtuvieron con una sola petición GET a la página indicada; otras páginas del mismo sitio ' +
      'pueden enviar encabezados distintos. Los valores de las cookies se recortaron en el reporte.',
    8.5,
  );
  return pdf.output();
}
