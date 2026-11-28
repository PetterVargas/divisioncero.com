import { PdfReport } from '@/lib/herramientas/pdf-layout';

import { formatCount, formatNetwork, type Network, type NetworkInfo } from './cidr';

export function buildSubnetReportPdf(info: NetworkInfo, split: { subnets: Network[]; total: bigint } | null): ArrayBuffer {
  const report = new PdfReport('Reporte de cálculo de subred');

  report.section('Red');
  report.row('Dirección consultada', info.address, { mono: true });
  report.row('Red (CIDR)', info.cidr, { mono: true });
  report.row('Tipo', info.type);
  if (info.netmask) report.row('Máscara', info.netmask, { mono: true });
  if (info.wildcard) report.row('Wildcard', info.wildcard, { mono: true });
  if (info.binaryMask) report.row('Máscara en binario', info.binaryMask, { mono: true });
  report.row('Dirección de red', info.network, { mono: true });
  if (info.broadcast) report.row('Broadcast', info.broadcast, { mono: true });
  report.row('Primer host', info.firstHost, { mono: true });
  report.row('Último host', info.lastHost, { mono: true });
  report.row('Total de direcciones', formatCount(info.totalAddresses));
  report.row('Hosts utilizables', formatCount(info.usableHosts));
  if (info.expanded) report.row('IPv6 expandida', info.expanded, { mono: true });

  if (split) {
    const shown = split.subnets.length;
    report.section(`Subredes /${split.subnets[0]?.prefix} (${formatCount(split.total)}${BigInt(shown) < split.total ? `, se muestran ${shown}` : ''})`);
    for (const net of split.subnets) report.monoLine(formatNetwork(net));
  }

  report.y += 4;
  report.paragraph('Cálculo realizado en el navegador. En IPv4 los hosts utilizables excluyen la dirección de red y el broadcast, salvo en /31 y /32.', 8.5);
  return report.output();
}
