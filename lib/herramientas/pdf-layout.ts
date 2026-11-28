/**
 * Maquetación común de los reportes PDF de las herramientas (A4, márgenes,
 * encabezado con logo, secciones y filas etiqueta/valor) y su descarga con el
 * SHA-256 del PDF en el nombre, para poder verificar su integridad después.
 */
import { jsPDF } from 'jspdf';

import { formatDateWithUtcOffset } from './datetime';
import { sha256Hex } from './hash';
import { REPORT_HEADER_OFFSET, drawDivisionCeroLogo, drawGeneratedByDivisionCero } from './pdf-report';

const MARGIN_X = 14;
const PAGE_WIDTH = 210;
const PAGE_BOTTOM = 280;
const TOP_Y = 20;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

export class PdfReport {
  readonly doc = new jsPDF({ unit: 'mm', format: 'a4' });
  y: number;

  constructor(title: string, private labelWidth = 44) {
    const { doc } = this;
    drawDivisionCeroLogo(doc, MARGIN_X);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(20, 20, 20);
    doc.text(title, MARGIN_X, TOP_Y + REPORT_HEADER_OFFSET);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    drawGeneratedByDivisionCero(doc, MARGIN_X, 26 + REPORT_HEADER_OFFSET);
    doc.text(`Fecha y hora de generación: ${formatDateWithUtcOffset(new Date())}`, MARGIN_X, 31 + REPORT_HEADER_OFFSET);
    this.y = 42 + REPORT_HEADER_OFFSET;
  }

  private ensureSpace(needed: number) {
    if (this.y + needed <= PAGE_BOTTOM) return;
    this.doc.addPage();
    this.y = TOP_Y;
  }

  section(title: string) {
    const { doc } = this;
    if (this.y > 42 + REPORT_HEADER_OFFSET) this.y += 4;
    this.ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(20, 20, 20);
    doc.text(title, MARGIN_X, this.y);
    doc.setDrawColor(200, 200, 200);
    doc.line(MARGIN_X, this.y + 1.5, PAGE_WIDTH - MARGIN_X, this.y + 1.5);
    this.y += 8;
  }

  row(label: string, value: string | null | undefined, { mono = false }: { mono?: boolean } = {}) {
    const { doc } = this;
    doc.setFontSize(10);
    doc.setFont(mono ? 'courier' : 'helvetica', 'normal');
    const lines: string[] = doc.splitTextToSize(value || 'No disponible', CONTENT_WIDTH - this.labelWidth);
    this.ensureSpace(lines.length * 5 + 2);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(60, 60, 60);
    doc.text(doc.splitTextToSize(label, this.labelWidth - 2), MARGIN_X, this.y);
    doc.setFont(mono ? 'courier' : 'helvetica', 'normal');
    doc.setTextColor(20, 20, 20);
    doc.text(lines, MARGIN_X + this.labelWidth, this.y);
    this.y += lines.length * 5 + 2;
  }

  paragraph(text: string, size = 9.5) {
    const { doc } = this;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(40, 40, 40);
    const lines: string[] = doc.splitTextToSize(text, CONTENT_WIDTH);
    this.ensureSpace(lines.length * 4.5 + 2);
    doc.text(lines, MARGIN_X, this.y);
    this.y += lines.length * 4.5 + 2;
  }

  /** Línea de texto monoespaciado a todo el ancho (hashes, URLs, indicadores). */
  monoLine(text: string) {
    const { doc } = this;
    doc.setFont('courier', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(20, 20, 20);
    const lines: string[] = doc.splitTextToSize(text, CONTENT_WIDTH);
    this.ensureSpace(lines.length * 4.2 + 1);
    doc.text(lines, MARGIN_X, this.y);
    this.y += lines.length * 4.2 + 1;
  }

  output(): ArrayBuffer {
    return this.doc.output('arraybuffer');
  }
}

/**
 * Descarga el PDF como `<nombre>-sha256-<hash>.pdf` y devuelve el hash para
 * mostrarlo en pantalla. Solo funciona en el navegador.
 */
export async function downloadPdfWithHash(pdfBytes: ArrayBuffer, baseName: string): Promise<{ hash: string; filename: string }> {
  const hash = await sha256Hex(pdfBytes);
  const filename = `${baseName}-sha256-${hash}.pdf`;
  const url = URL.createObjectURL(new Blob([pdfBytes], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return { hash, filename };
}
