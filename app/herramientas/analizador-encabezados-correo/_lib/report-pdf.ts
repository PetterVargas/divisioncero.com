import { PdfReport } from '@/lib/herramientas/pdf-layout';

import { formatDelay, type HeaderAnalysis, type Severity } from './headers';

const SEVERITY_LABEL: Record<Severity, string> = {
  ok: 'Correcto',
  info: 'Información',
  warning: 'Advertencia',
  danger: 'Peligro',
};

export function buildHeaderReportPdf(analysis: HeaderAnalysis): ArrayBuffer {
  const report = new PdfReport('Reporte de encabezados de correo');
  const { summary } = analysis;

  report.section('Resumen del mensaje');
  report.row('Veredicto', SEVERITY_LABEL[analysis.verdict]);
  report.row('De (From)', summary.from);
  report.row('Para (To)', summary.to);
  report.row('Asunto', summary.subject);
  report.row('Fecha', summary.date);
  report.row('Return-Path', summary.returnPath);
  report.row('Reply-To', summary.replyTo);
  if (summary.sender) report.row('Sender', summary.sender);
  report.row('Message-ID', summary.messageId);
  report.row('Cliente de correo', summary.mailer);
  report.row('IP de origen', analysis.originIp);
  report.row('IPs públicas', analysis.publicIps.join(', '));

  report.section('Autenticación');
  report.row('Evaluado por', analysis.authServer);
  for (const check of analysis.auth) {
    report.row(
      check.method.toUpperCase(),
      check.result ? `${check.result}${check.domain ? ` (${check.domain})` : ''}` : 'Sin resultado',
    );
  }
  for (const sig of analysis.dkimSignatures) {
    report.row('Firma DKIM', `${sig.domain ?? '?'} · selector ${sig.selector ?? '?'} · ${sig.algorithm ?? '?'}`);
  }

  report.section('Hallazgos');
  for (const finding of analysis.findings) {
    report.row(SEVERITY_LABEL[finding.severity], `${finding.title}. ${finding.detail}`);
  }

  if (analysis.hops.length > 0) {
    report.section(`Ruta del mensaje (${analysis.hops.length} saltos, demora total ${formatDelay(analysis.totalDelaySeconds)})`);
    for (const hop of analysis.hops) {
      const parts = [
        `De: ${hop.from ?? 'desconocido'}`,
        `Por: ${hop.by ?? 'desconocido'}`,
        hop.with ? `Protocolo: ${hop.with}` : null,
        hop.ips.length ? `IP: ${hop.ips.join(', ')}` : null,
        hop.date ? `Fecha: ${hop.date.toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC')}` : null,
        `Demora: ${formatDelay(hop.delaySeconds)}`,
      ].filter(Boolean);
      report.row(`Salto ${hop.index}`, parts.join(' · '));
    }
  }

  report.section('Encabezados originales');
  for (const field of analysis.fields) {
    report.row(field.name, field.value, { mono: true });
  }

  report.y += 4;
  report.paragraph(
    'El análisis se basa solo en el texto del encabezado y se hizo en el navegador. Los campos From, Reply-To, ' +
      'Date y los Received más antiguos los puede escribir el remitente; los más confiables son los Received y el ' +
      'Authentication-Results que agregó el proveedor de correo de quien recibió el mensaje (los de más arriba).',
    8.5,
  );

  return report.output();
}
