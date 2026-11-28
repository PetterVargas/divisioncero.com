import { PdfReport } from '@/lib/herramientas/pdf-layout';

import { defang, IOC_TYPES, type Ioc } from './iocs';

export interface IocReportOptions {
  defanged: boolean;
  /** Caracteres del texto analizado (no se incluye el texto en el reporte). */
  sourceLength: number;
  sourceSha256: string;
}

export function buildIocReportPdf(iocs: Ioc[], options: IocReportOptions): ArrayBuffer {
  const report = new PdfReport('Reporte de indicadores de compromiso (IOCs)');

  report.section('Resumen');
  report.row('Indicadores', String(iocs.length));
  for (const { type, label } of IOC_TYPES) {
    const count = iocs.filter((i) => i.type === type).length;
    if (count) report.row(label, String(count));
  }
  const privateCount = iocs.filter((i) => i.private).length;
  if (privateCount) report.row('IPs privadas', String(privateCount));
  report.row('Formato', options.defanged ? 'Desactivados (defang)' : 'Tal como aparecen (activos)');
  report.row('Texto analizado', `${options.sourceLength.toLocaleString('es-CO')} caracteres`);
  report.row('SHA-256 del texto', options.sourceSha256, { mono: true });

  for (const { type, label } of IOC_TYPES) {
    const items = iocs.filter((i) => i.type === type);
    if (!items.length) continue;
    report.section(`${label} (${items.length})`);
    for (const ioc of items) {
      const value = options.defanged ? defang(ioc.value, ioc.type) : ioc.value;
      const extras = [ioc.private ? 'privada' : null, ioc.count > 1 ? `×${ioc.count}` : null].filter(Boolean).join(', ');
      report.monoLine(extras ? `${value}  (${extras})` : value);
    }
  }

  report.y += 4;
  report.paragraph(
    'Los indicadores se extrajeron automáticamente en el navegador con expresiones regulares; revisa los resultados ' +
      'antes de bloquearlos, porque pueden incluir dominios o IPs legítimos mencionados en el texto. El SHA-256 del ' +
      'texto analizado permite comprobar más adelante de qué documento salió este reporte.',
    8.5,
  );

  return report.output();
}
