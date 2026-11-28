import { PdfReport } from '@/lib/herramientas/pdf-layout';

import type { CtResult } from './ct';

export function buildCtReportPdf(result: CtResult, onlyValid: boolean): ArrayBuffer {
  const report = new PdfReport('Reporte de subdominios (Certificate Transparency)');

  const resolved = result.subdomains.filter((s) => s.resolves !== undefined);
  report.section('Resumen');
  report.row('Dominio', result.domain);
  report.row('Consultado', result.queriedAt.replace('T', ' ').slice(0, 19) + ' UTC');
  report.row('Fuente', `crt.sh${onlyValid ? ' (solo certificados vigentes)' : ''}`);
  report.row('Certificados', String(result.totalCertificates));
  report.row('Nombres encontrados', String(result.subdomains.length));
  report.row('Con certificado vigente', String(result.subdomains.filter((s) => s.active).length));
  if (resolved.length) report.row('Resuelven en DNS', `${resolved.filter((s) => s.resolves).length} de ${resolved.length} comprobados`);
  report.row('Emisores', result.issuers.slice(0, 6).map((i) => `${i.name} (${i.count})`).join(', '));

  report.section(`Subdominios (${result.subdomains.length})`);
  for (const s of result.subdomains) {
    const flags = [
      `${s.certificates} cert.`,
      s.active ? 'vigente' : `vencido ${s.lastSeen.slice(0, 10)}`,
      s.resolves === undefined ? null : s.resolves ? `DNS: ${(s.ips ?? []).slice(0, 3).join(' ')}` : 'no resuelve',
    ].filter(Boolean);
    report.monoLine(`${s.wildcard ? '*.' : ''}${s.name}  ·  ${flags.join(' · ')}`);
  }

  report.y += 4;
  report.paragraph(
    'Los nombres provienen de los registros públicos de Certificate Transparency (crt.sh). Un nombre en un ' +
      'certificado indica que el host existió, no que siga activo; los nombres que no resuelven en el DNS pueden ' +
      'quedar expuestos a toma de subdominio si alguna vez apuntaron a un servicio externo.',
    8.5,
  );
  return report.output();
}
