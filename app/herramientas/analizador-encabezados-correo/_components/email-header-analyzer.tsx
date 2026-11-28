'use client';

import { useMemo, useRef, useState } from 'react';

import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileDown,
  FileUp,
  Info,
  Loader2,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  XCircle,
} from 'lucide-react';

import { Alert, AlertDescription } from '@/components/herramientas/ui/alert';
import { Badge } from '@/components/herramientas/ui/badge';
import { Button } from '@/components/herramientas/ui/button';
import { Heading } from '@/components/herramientas/ui/heading';
import { Label } from '@/components/herramientas/ui/label';
import { toast } from '@/components/herramientas/ui/sonner';
import { Textarea } from '@/components/herramientas/ui/textarea';
import { downloadPdfWithHash } from '@/lib/herramientas/pdf-layout';
import { cn } from '@/lib/herramientas/utils';

import { analyzeHeaders, formatDelay, SAMPLE_HEADERS, type HeaderAnalysis, type Severity } from '../_lib/headers';
import { buildHeaderReportPdf } from '../_lib/report-pdf';

const MAX_INPUT = 200_000;

const SEVERITY_STYLE: Record<Severity, { label: string; badge: 'success' | 'info' | 'warning' | 'destructive'; icon: typeof Info }> = {
  ok: { label: 'Correcto', badge: 'success', icon: CheckCircle2 },
  info: { label: 'Información', badge: 'info', icon: Info },
  warning: { label: 'Advertencia', badge: 'warning', icon: AlertTriangle },
  danger: { label: 'Peligro', badge: 'destructive', icon: XCircle },
};

const VERDICT_TEXT: Record<Severity, string> = {
  ok: 'No se encontraron señales de suplantación en el encabezado.',
  info: 'No hay alertas graves, pero revisa los detalles informativos.',
  warning: 'Hay señales que merecen cuidado: verifica el remitente por otro medio antes de actuar.',
  danger: 'El encabezado muestra señales fuertes de suplantación o de un mensaje no autenticado.',
};

function resultBadge(result: string | null): 'success' | 'warning' | 'destructive' | 'secondary' {
  if (result === 'pass') return 'success';
  if (result === 'fail') return 'destructive';
  if (!result) return 'secondary';
  return 'warning';
}

function formatHopDate(date: Date | null): string {
  if (!date) return '—';
  return date.toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'medium' });
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="flex flex-col gap-0.5 px-3 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <span className="text-muted-foreground shrink-0 text-sm">{label}</span>
      <span className="text-sm font-medium break-all sm:text-right">{value}</span>
    </div>
  );
}

export function EmailHeaderAnalyzer() {
  const [input, setInput] = useState('');
  const [analysis, setAnalysis] = useState<HeaderAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [lastHash, setLastHash] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const run = (text: string) => {
    setError(null);
    setLastHash(null);
    if (!text.trim()) {
      setError('Pega el encabezado del correo o carga un archivo .eml.');
      setAnalysis(null);
      return;
    }
    if (text.length > MAX_INPUT) {
      setError('El texto es demasiado largo. Pega solo el encabezado (la parte antes del cuerpo del mensaje).');
      return;
    }
    const result = analyzeHeaders(text);
    if (result.fields.length === 0) {
      setError('No se reconocieron encabezados. Deben ser líneas del tipo "Nombre: valor", como "From:" o "Received:".');
      setAnalysis(null);
      return;
    }
    setAnalysis(result);
  };

  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    // Solo interesa el encabezado: basta con el primer tramo del archivo.
    const text = await file.slice(0, MAX_INPUT).text();
    setInput(text);
    run(text);
    if (fileRef.current) fileRef.current.value = '';
  };

  const reset = () => {
    setInput('');
    setAnalysis(null);
    setError(null);
    setShowAll(false);
    setLastHash(null);
  };

  const downloadReport = async () => {
    if (!analysis) return;
    setIsGeneratingPdf(true);
    try {
      const { hash, filename } = await downloadPdfWithHash(buildHeaderReportPdf(analysis), 'reporte-encabezados-correo');
      setLastHash(hash);
      toast.success('PDF descargado', { description: filename });
    } catch (err) {
      toast.error('Error al generar el PDF', { description: err instanceof Error ? err.message : 'Error desconocido' });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const verdict = analysis ? SEVERITY_STYLE[analysis.verdict] : null;
  const sortedFindings = useMemo(() => {
    const order: Severity[] = ['danger', 'warning', 'info', 'ok'];
    return analysis ? [...analysis.findings].sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity)) : [];
  }, [analysis]);

  return (
    <div className="w-full max-w-4xl space-y-6">
      <div className="bg-card space-y-6 rounded-lg border p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading level={3}>Analizador de Encabezados de Correo</Heading>
          {(input || analysis) && (
            <Button variant="outline" onClick={reset} data-test="reset-button">
              <RotateCcw className="mr-2 h-4 w-4" />
              Limpiar
            </Button>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="headers-input">Encabezado completo del correo</Label>
          <Textarea
            id="headers-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={'Received: from ...\nAuthentication-Results: ...\nFrom: ...\nSubject: ...'}
            className="min-h-[220px] font-mono text-xs"
            spellCheck={false}
            data-test="headers-input"
          />
          <p className="text-muted-foreground text-xs">
            En Gmail: menú ⋮ → «Mostrar original». En Outlook: «Ver» → «Ver detalles del mensaje». En Apple Mail: «Visualización»
            → «Mensaje» → «Todos los encabezados». El análisis se hace en tu navegador: el texto no se envía a ningún servidor.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => run(input)} data-test="analyze-button">
            <ScanSearch className="mr-2 h-4 w-4" />
            Analizar
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <FileUp className="mr-2 h-4 w-4" />
            Cargar .eml
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setInput(SAMPLE_HEADERS);
              run(SAMPLE_HEADERS);
            }}
            data-test="sample-button"
          >
            Ver un ejemplo de phishing
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".eml,.txt,message/rfc822,text/plain"
            className="hidden"
            onChange={(e) => void loadFile(e.target.files?.[0])}
          />
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>

      {analysis && verdict && (
        <div className="space-y-6" data-test="results">
          <div
            className={cn(
              'flex items-start gap-3 rounded-lg border p-4',
              analysis.verdict === 'danger' && 'border-destructive bg-destructive/5',
              analysis.verdict === 'warning' && 'border-orange-500 bg-orange-500/5',
              analysis.verdict === 'ok' && 'border-green-500 bg-green-500/5',
            )}
          >
            <verdict.icon className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="space-y-1">
              <p className="font-semibold">Veredicto: {verdict.label}</p>
              <p className="text-muted-foreground text-sm">{VERDICT_TEXT[analysis.verdict]}</p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Button onClick={downloadReport} disabled={isGeneratingPdf} className="self-start" data-test="download-pdf">
              {isGeneratingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
              Descargar reporte PDF
            </Button>
            {lastHash && (
              <div className="bg-muted rounded-md p-3 text-xs">
                <p className="mb-1 font-medium">Hash SHA-256 del último PDF descargado:</p>
                <p className="text-muted-foreground font-mono break-all">{lastHash}</p>
              </div>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {analysis.auth.map((check) => (
              <div key={check.method} className="bg-card rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{check.method.toUpperCase()}</span>
                  <Badge variant={resultBadge(check.result)}>{check.result ?? 'sin dato'}</Badge>
                </div>
                <p className="text-muted-foreground mt-2 text-xs break-all">{check.domain ?? 'Dominio no indicado'}</p>
              </div>
            ))}
          </div>
          {analysis.authServer && (
            <p className="text-muted-foreground -mt-3 text-xs">Resultados registrados por {analysis.authServer}.</p>
          )}

          <div className="bg-card space-y-3 rounded-lg border p-6">
            <Heading level={4}>Hallazgos</Heading>
            <ul className="space-y-3">
              {sortedFindings.map((finding) => {
                const style = SEVERITY_STYLE[finding.severity];
                return (
                  <li key={finding.title} className="flex gap-3">
                    <style.icon
                      className={cn(
                        'mt-0.5 h-4 w-4 shrink-0',
                        finding.severity === 'ok' && 'text-green-500',
                        finding.severity === 'info' && 'text-blue-500',
                        finding.severity === 'warning' && 'text-orange-500',
                        finding.severity === 'danger' && 'text-destructive',
                      )}
                    />
                    <div>
                      <p className="text-sm font-medium">{finding.title}</p>
                      <p className="text-muted-foreground text-sm">{finding.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="bg-card space-y-3 rounded-lg border p-6">
            <Heading level={4}>Resumen del mensaje</Heading>
            <div className="divide-y rounded-lg border">
              <Row label="De (From)" value={analysis.summary.from} />
              <Row label="Para (To)" value={analysis.summary.to} />
              <Row label="Asunto" value={analysis.summary.subject} />
              <Row label="Fecha" value={analysis.summary.date} />
              <Row label="Return-Path" value={analysis.summary.returnPath} />
              <Row label="Reply-To" value={analysis.summary.replyTo} />
              <Row label="Sender" value={analysis.summary.sender} />
              <Row label="Message-ID" value={analysis.summary.messageId} />
              <Row label="Cliente de correo" value={analysis.summary.mailer} />
              <Row label="IP de origen probable" value={analysis.originIp} />
              <Row
                label="Firmas DKIM"
                value={
                  analysis.dkimSignatures.length
                    ? analysis.dkimSignatures.map((s) => `${s.domain ?? '?'} (selector ${s.selector ?? '?'}, ${s.algorithm ?? '?'})`).join(' · ')
                    : null
                }
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {analysis.summary.fromDomain && (
                <Button variant="outline" size="sm" asChild>
                  <a href={`/herramientas/seguridad-correo-dominio?dominio=${encodeURIComponent(analysis.summary.fromDomain)}`}>
                    <ShieldAlert className="mr-2 h-4 w-4" />
                    Revisar SPF, DKIM y DMARC de {analysis.summary.fromDomain}
                  </a>
                </Button>
              )}
              <Button variant="outline" size="sm" asChild>
                <a href="/herramientas/whois-ip-y-dominio">Consultar WHOIS de una IP o dominio</a>
              </Button>
            </div>
          </div>

          {analysis.hops.length > 0 && (
            <div className="bg-card space-y-3 rounded-lg border p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Heading level={4}>Ruta del mensaje</Heading>
                <span className="text-muted-foreground text-xs">
                  {analysis.hops.length} saltos · demora total {formatDelay(analysis.totalDelaySeconds)}
                </span>
              </div>
              <p className="text-muted-foreground text-xs">
                Del primer servidor (origen) al último (tu proveedor). Los saltos más antiguos los puede inventar el remitente; los
                últimos los agregó tu proveedor y son los más confiables.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted-foreground border-b text-xs">
                    <tr>
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">De</th>
                      <th className="py-2 pr-3">Por</th>
                      <th className="py-2 pr-3">IP</th>
                      <th className="py-2 pr-3">Fecha</th>
                      <th className="py-2">Demora</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {analysis.hops.map((hop) => (
                      <tr key={hop.index} className="align-top">
                        <td className="py-2 pr-3 font-mono text-xs">{hop.index}</td>
                        <td className="py-2 pr-3 break-all">{hop.from ?? '—'}</td>
                        <td className="py-2 pr-3 break-all">
                          {hop.by ?? '—'}
                          {hop.with && <span className="text-muted-foreground block text-xs">{hop.with}</span>}
                        </td>
                        <td className="py-2 pr-3 font-mono text-xs">
                          {hop.ips.length === 0
                            ? '—'
                            : hop.ips.map((ip) =>
                                analysis.publicIps.includes(ip) ? (
                                  <a
                                    key={ip}
                                    href={`https://www.abuseipdb.com/check/${encodeURIComponent(ip)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary inline-flex items-center gap-1 underline underline-offset-2"
                                    title="Ver reputación en AbuseIPDB (sitio externo)"
                                  >
                                    {ip}
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                ) : (
                                  <span key={ip} className="text-muted-foreground block" title="IP privada o reservada">
                                    {ip} (privada)
                                  </span>
                                ),
                              )}
                        </td>
                        <td className="py-2 pr-3 text-xs whitespace-nowrap">{formatHopDate(hop.date)}</td>
                        <td
                          className={cn(
                            'py-2 text-xs whitespace-nowrap',
                            hop.delaySeconds !== null && hop.delaySeconds > 300 && 'font-semibold text-orange-500',
                          )}
                        >
                          {formatDelay(hop.delaySeconds)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="bg-card space-y-3 rounded-lg border p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Heading level={4}>Todos los encabezados ({analysis.fields.length})</Heading>
              <Button variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>
                {showAll ? 'Ocultar' : 'Mostrar'}
              </Button>
            </div>
            {showAll && (
              <div className="divide-y rounded-lg border">
                {analysis.fields.map((field, i) => (
                  <div key={`${field.name}-${i}`} className="grid gap-1 px-3 py-2 sm:grid-cols-[180px_1fr]">
                    <span className="font-mono text-xs font-semibold break-all">{field.name}</span>
                    <span className="font-mono text-xs break-all">{field.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
}
