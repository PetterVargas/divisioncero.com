import { PdfReport } from '@/lib/herramientas/pdf-layout';

import type { DomainAge, Severity, UrlAnalysis } from './url-analysis';

const SEVERITY_LABEL: Record<Severity, string> = {
  ok: 'Correcto',
  info: 'Información',
  warning: 'Advertencia',
  danger: 'Peligro',
};

export function buildUrlReportPdf(analysis: UrlAnalysis, age: DomainAge | null): ArrayBuffer {
  const report = new PdfReport('Reporte de análisis de URL');

  report.section('URL analizada');
  report.row('Veredicto', SEVERITY_LABEL[analysis.verdict]);
  report.row('URL (desactivada)', analysis.defangedUrl, { mono: true });
  report.row('Dominio real', analysis.organizationalDomain);
  if (analysis.unicodeHostname !== analysis.hostname) report.row('Se muestra como', analysis.unicodeHostname);
  if (age) {
    report.row(
      'Antigüedad del dominio',
      age.registered ? `${age.days} días (registrado el ${age.registered.toISOString().slice(0, 10)})` : 'No disponible',
    );
    if (age.registrar) report.row('Registrador', age.registrar);
  }

  report.section('Hallazgos');
  for (const f of analysis.findings) report.row(SEVERITY_LABEL[f.severity], `${f.title}. ${f.detail}`);

  report.section('Estructura');
  report.row('Protocolo', analysis.protocol);
  if (analysis.username) report.row('Usuario (antes de @)', analysis.username);
  report.row('Host', analysis.hostname, { mono: true });
  report.row('Subdominio', analysis.subdomain || '(ninguno)');
  if (analysis.port) report.row('Puerto', analysis.port);
  report.row('Ruta', analysis.path, { mono: true });
  for (const p of analysis.params) {
    const note = [p.tracking ? 'rastreo' : null, p.embeddedUrl ? `redirige a ${p.embeddedUrl}` : null].filter(Boolean).join(' · ');
    report.row(`Parámetro ${p.key}`, note ? `${p.value} (${note})` : p.value, { mono: true });
  }
  if (analysis.fragment) report.row('Fragmento (#)', analysis.fragment, { mono: true });

  report.y += 4;
  report.paragraph(
    'El análisis es estático: se hizo en el navegador sin visitar la URL. Una dirección sin alertas puede llevar ' +
      'a un sitio malicioso; confirma su reputación en servicios como VirusTotal o urlscan.io.',
    8.5,
  );
  return report.output();
}
