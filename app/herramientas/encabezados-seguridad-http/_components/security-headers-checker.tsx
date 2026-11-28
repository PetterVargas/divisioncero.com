'use client';

import { useRef, useState } from 'react';

import { AlertTriangle, CheckCircle2, FileDown, Info, Loader2, Search, XCircle } from 'lucide-react';

import { TurnstileWidget, type TurnstileHandle } from '@/components/herramientas/turnstile-widget';
import { Alert, AlertDescription } from '@/components/herramientas/ui/alert';
import { Badge } from '@/components/herramientas/ui/badge';
import { Button } from '@/components/herramientas/ui/button';
import { Heading } from '@/components/herramientas/ui/heading';
import { Input } from '@/components/herramientas/ui/input';
import { Label } from '@/components/herramientas/ui/label';
import { toast } from '@/components/herramientas/ui/sonner';
import { downloadPdfWithHash } from '@/lib/herramientas/pdf-layout';
import { CAPTCHA_HEADER } from '@/lib/herramientas/turnstile';
import { cn } from '@/lib/herramientas/utils';

import { buildHeadersReportPdf } from '../_lib/report-pdf';
import {
  analyzeHeaders,
  validateTargetUrl,
  type HeadersReport,
  type HeadersResponse,
  type Status,
} from '../_lib/security-headers';

const STATUS: Record<Status, { label: string; badge: 'success' | 'warning' | 'destructive' | 'info'; icon: typeof Info; color: string }> = {
  ok: { label: 'Correcto', badge: 'success', icon: CheckCircle2, color: 'text-green-500' },
  warning: { label: 'Mejorable', badge: 'warning', icon: AlertTriangle, color: 'text-orange-500' },
  danger: { label: 'Riesgo', badge: 'destructive', icon: XCircle, color: 'text-destructive' },
  info: { label: 'Información', badge: 'info', icon: Info, color: 'text-blue-500' },
};

const GRADE_COLOR: Record<HeadersReport['grade'], string> = {
  'A+': 'text-green-500 border-green-500',
  A: 'text-green-500 border-green-500',
  B: 'text-green-600 border-green-600',
  C: 'text-orange-500 border-orange-500',
  D: 'text-orange-600 border-orange-600',
  F: 'text-destructive border-destructive',
};

export function SecurityHeadersChecker() {
  const [input, setInput] = useState('');
  const [data, setData] = useState<HeadersResponse | null>(null);
  const [report, setReport] = useState<HeadersReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<TurnstileHandle>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [lastHash, setLastHash] = useState<string | null>(null);

  const run = async () => {
    setError(null);
    const valid = validateTargetUrl(input);
    if ('error' in valid) {
      setError(valid.error);
      return;
    }
    if (!captchaToken) {
      setError('Completa la verificación anti-bots antes de revisar.');
      return;
    }
    setLoading(true);
    setData(null);
    setReport(null);
    setLastHash(null);
    try {
      const response = await fetch('/herramientas/api/encabezados-http', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', [CAPTCHA_HEADER]: captchaToken },
        body: JSON.stringify({ url: valid.url.href }),
      });
      const result = await response.json().catch(() => null);
      if (!result) throw new Error(`HTTP ${response.status}`);
      if (!result.success) throw new Error(result.error ?? 'No se pudo revisar el sitio.');
      setData(result.data);
      setReport(analyzeHeaders(result.data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo revisar el sitio.');
    } finally {
      setLoading(false);
      captchaRef.current?.reset();
      setCaptchaToken(null);
    }
  };

  const downloadReport = async () => {
    if (!data || !report) return;
    setIsGeneratingPdf(true);
    try {
      const { hash, filename } = await downloadPdfWithHash(buildHeadersReportPdf(data, report), 'reporte-encabezados-http');
      setLastHash(hash);
      toast.success('PDF descargado', { description: filename });
    } catch (err) {
      toast.error('Error al generar el PDF', { description: err instanceof Error ? err.message : 'Error desconocido' });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="w-full max-w-4xl space-y-6">
      <form
        className="bg-card space-y-5 rounded-lg border p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <Heading level={3}>Encabezados de seguridad HTTP</Heading>
        <div className="space-y-2">
          <Label htmlFor="site-input">Sitio web</Label>
          <Input
            id="site-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="ejemplo.com"
            autoComplete="off"
            spellCheck={false}
            data-test="site-input"
          />
          <p className="text-muted-foreground text-xs">
            Un servidor de DivisionCero hace una sola petición a la página (como un navegador) y lee sus encabezados, sin
            descargar el contenido. No se guarda nada.
          </p>
        </div>
        <TurnstileWidget ref={captchaRef} onToken={setCaptchaToken} />
        <Button type="submit" disabled={loading || !input.trim() || !captchaToken} data-test="check-button">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
          Revisar sitio
        </Button>
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </form>

      {data && report && (
        <div className="space-y-6" data-test="results">
          <div className="bg-card space-y-4 rounded-lg border p-6">
            <div className="flex flex-wrap items-center gap-6">
              <div
                className={cn('flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 text-3xl font-bold', GRADE_COLOR[report.grade])}
                aria-label={`Nota ${report.grade}`}
              >
                {report.grade}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-semibold break-all">{data.finalUrl}</p>
                <p className="text-muted-foreground text-sm">
                  Puntaje {report.score}/100 · respuesta HTTP {data.status}
                  {data.redirects.length > 0 && ` · ${data.redirects.length} redirección${data.redirects.length > 1 ? 'es' : ''}`}
                </p>
                <div className="bg-muted mt-2 h-2 w-full overflow-hidden rounded-full">
                  <div className="bg-primary h-full rounded-full" style={{ width: `${report.score}%` }} />
                </div>
              </div>
            </div>
            {data.redirects.length > 0 && (
              <div className="text-muted-foreground space-y-1 text-xs">
                {data.redirects.map((r) => (
                  <p key={r.url} className="font-mono break-all">
                    {r.status} {r.url} → {r.location}
                  </p>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={() => void downloadReport()} disabled={isGeneratingPdf} data-test="download-pdf">
                {isGeneratingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                Descargar reporte PDF
              </Button>
            </div>
            {lastHash && (
              <div className="bg-muted rounded-md p-3 text-xs">
                <p className="mb-1 font-medium">Hash SHA-256 del último PDF descargado:</p>
                <p className="text-muted-foreground font-mono break-all">{lastHash}</p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {report.checks.map((check) => {
              const s = STATUS[check.status];
              return (
                <div key={check.id} className="bg-card space-y-2 rounded-lg border p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <s.icon className={cn('h-5 w-5', s.color)} />
                      <span className="font-semibold">{check.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {check.maxPoints > 0 && (
                        <span className="text-muted-foreground text-xs">
                          {check.points}/{check.maxPoints} pts
                        </span>
                      )}
                      <Badge variant={s.badge}>{s.label}</Badge>
                    </div>
                  </div>
                  <p className="text-sm">{check.summary}</p>
                  {check.notes.length > 0 && (
                    <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
                      {check.notes.map((n) => (
                        <li key={n}>{n}</li>
                      ))}
                    </ul>
                  )}
                  {check.value && <p className="bg-muted rounded-md p-2 font-mono text-xs break-all">{check.value}</p>}
                </div>
              );
            })}
          </div>

          {report.leaks.length > 0 && (
            <div className="bg-card space-y-2 rounded-lg border border-orange-500 p-5">
              <p className="font-semibold">Información de versiones expuesta</p>
              <p className="text-muted-foreground text-sm">
                Estos encabezados revelan el software y su versión, lo que ayuda a un atacante a buscar vulnerabilidades conocidas.
                Conviene ocultarlos.
              </p>
              {report.leaks.map((l) => (
                <p key={l.header} className="font-mono text-xs break-all">
                  {l.header}: {l.value}
                </p>
              ))}
            </div>
          )}

          <div className="bg-card space-y-3 rounded-lg border p-6">
            <div className="flex items-center justify-between">
              <Heading level={4}>Encabezados recibidos ({data.headers.length + data.setCookies.length})</Heading>
              <Button size="sm" variant="ghost" onClick={() => setShowRaw((v) => !v)}>
                {showRaw ? 'Ocultar' : 'Mostrar'}
              </Button>
            </div>
            {showRaw && (
              <div className="divide-y rounded-lg border">
                {data.headers.map(([k, v], i) => (
                  <div key={`${k}-${i}`} className="grid gap-1 px-3 py-2 sm:grid-cols-[220px_1fr]">
                    <span className="font-mono text-xs font-semibold">{k}</span>
                    <span className="font-mono text-xs break-all">{v}</span>
                  </div>
                ))}
                {data.setCookies.map((c, i) => (
                  <div key={`cookie-${i}`} className="grid gap-1 px-3 py-2 sm:grid-cols-[220px_1fr]">
                    <span className="font-mono text-xs font-semibold">set-cookie</span>
                    <span className="font-mono text-xs break-all">{c}</span>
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
