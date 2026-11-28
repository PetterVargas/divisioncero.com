'use client';

import { useMemo, useState } from 'react';

import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileDown,
  Info,
  Link2,
  Loader2,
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

import { buildUrlReportPdf } from '../_lib/report-pdf';
import { analyzeUrl, fetchDomainAge, SAMPLE_URLS, type DomainAge, type Severity, type UrlAnalysis } from '../_lib/url-analysis';

const SEVERITY: Record<Severity, { label: string; icon: typeof Info; color: string; box: string }> = {
  ok: { label: 'Sin señales de engaño', icon: CheckCircle2, color: 'text-green-500', box: 'border-green-500 bg-green-500/5' },
  info: { label: 'Revisa los detalles', icon: Info, color: 'text-blue-500', box: '' },
  warning: { label: 'Sospechosa', icon: AlertTriangle, color: 'text-orange-500', box: 'border-orange-500 bg-orange-500/5' },
  danger: { label: 'Peligrosa', icon: XCircle, color: 'text-destructive', box: 'border-destructive bg-destructive/5' },
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 px-3 py-2 sm:grid-cols-[170px_1fr]">
      <span className="text-muted-foreground text-sm">{label}</span>
      <span className="font-mono text-xs break-all">{children}</span>
    </div>
  );
}

export function UrlAnalyzer() {
  const [input, setInput] = useState('');
  const [analysis, setAnalysis] = useState<UrlAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [age, setAge] = useState<DomainAge | null>(null);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [ageLoading, setAgeLoading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [lastHash, setLastHash] = useState<string | null>(null);

  const run = (value: string) => {
    setError(null);
    setAge(null);
    setAgeError(null);
    setLastHash(null);
    if (!value.trim()) {
      setError('Pega una URL para analizar.');
      return;
    }
    try {
      setAnalysis(analyzeUrl(value));
    } catch {
      setAnalysis(null);
      setError('No parece una URL válida. Revisa que esté completa.');
    }
  };

  const lookupAge = async () => {
    if (!analysis || analysis.isIp) return;
    setAgeLoading(true);
    setAgeError(null);
    try {
      setAge(await fetchDomainAge(analysis.organizationalDomain, AbortSignal.timeout(15000)));
    } catch (err) {
      setAgeError(err instanceof Error ? err.message : 'No se pudo consultar la antigüedad.');
    } finally {
      setAgeLoading(false);
    }
  };

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error('No se pudo copiar al portapapeles');
    }
  };

  const downloadReport = async () => {
    if (!analysis) return;
    setIsGeneratingPdf(true);
    try {
      const { hash, filename } = await downloadPdfWithHash(buildUrlReportPdf(analysis, age), 'reporte-url');
      setLastHash(hash);
      toast.success('PDF descargado', { description: filename });
    } catch (err) {
      toast.error('Error al generar el PDF', { description: err instanceof Error ? err.message : 'Error desconocido' });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const sorted = useMemo(() => {
    const order: Severity[] = ['danger', 'warning', 'info', 'ok'];
    return analysis ? [...analysis.findings].sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity)) : [];
  }, [analysis]);

  const verdict = analysis ? SEVERITY[analysis.verdict] : null;
  const ageSeverity: Severity | null = age?.days == null ? null : age.days < 30 ? 'danger' : age.days < 180 ? 'warning' : 'ok';

  return (
    <div className="w-full max-w-4xl space-y-6">
      <form
        className="bg-card space-y-5 rounded-lg border p-6"
        onSubmit={(e) => {
          e.preventDefault();
          run(input);
        }}
      >
        <Heading level={3}>Analizador de URL sospechosa</Heading>
        <div className="space-y-2">
          <Label htmlFor="url-input">URL</Label>
          <Textarea
            id="url-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                run(input);
              }
            }}
            placeholder="https://ejemplo.com/ruta?parametro=valor"
            className="min-h-[80px] font-mono text-xs"
            spellCheck={false}
            data-test="url-input"
          />
          <p className="text-muted-foreground text-xs">
            Se analiza en tu navegador sin abrir la URL. Acepta enlaces desactivados como <code>hxxps://ejemplo[.]com</code>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" data-test="analyze-button">
            <Link2 className="mr-2 h-4 w-4" />
            Analizar
          </Button>
          <span className="text-muted-foreground text-xs">Ejemplos:</span>
          {SAMPLE_URLS.map((sample, i) => (
            <Button
              key={sample}
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setInput(sample);
                run(sample);
              }}
            >
              {i + 1}
            </Button>
          ))}
        </div>
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </form>

      {analysis && verdict && (
        <div className="space-y-6" data-test="results">
          <div className={cn('space-y-3 rounded-lg border p-5', verdict.box)}>
            <div className="flex items-center gap-3">
              <verdict.icon className={cn('h-6 w-6 shrink-0', verdict.color)} />
              <p className="text-lg font-semibold">{verdict.label}</p>
            </div>
            <p className="text-sm">
              Dominio real: <span className="font-mono font-semibold">{analysis.organizationalDomain || analysis.hostname}</span>
              {analysis.unicodeHostname !== analysis.hostname && (
                <span className="text-muted-foreground"> (se muestra como {analysis.unicodeHostname})</span>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void downloadReport()} disabled={isGeneratingPdf} data-test="download-pdf">
                {isGeneratingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                Descargar reporte PDF
              </Button>
              {!analysis.isIp && analysis.organizationalDomain && (
                <Button size="sm" variant="outline" onClick={() => void lookupAge()} disabled={ageLoading}>
                  {ageLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CalendarClock className="mr-2 h-4 w-4" />}
                  Consultar antigüedad del dominio
                </Button>
              )}
              {analysis.hostname && (
                <>
                  <Button size="sm" variant="outline" asChild>
                    <a
                      href={`https://www.virustotal.com/gui/domain/${encodeURIComponent(analysis.hostname)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      VirusTotal <ExternalLink className="ml-2 h-3 w-3" />
                    </a>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <a
                      href={`https://urlscan.io/search/#${encodeURIComponent(`domain:${analysis.hostname}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      urlscan.io <ExternalLink className="ml-2 h-3 w-3" />
                    </a>
                  </Button>
                </>
              )}
            </div>
            {age && ageSeverity && (
              <p className={cn('text-sm font-medium', SEVERITY[ageSeverity].color)}>
                Registrado hace {age.days} días ({age.registered?.toLocaleDateString('es-CO', { dateStyle: 'long' })})
                {age.registrar ? ` con ${age.registrar}` : ''}.
                {ageSeverity === 'danger' && ' Un dominio de menos de un mes es muy sospechoso.'}
                {ageSeverity === 'warning' && ' Es un dominio reciente: desconfía si dice ser una empresa conocida.'}
              </p>
            )}
            {age && !age.registered && <p className="text-muted-foreground text-sm">El registro no publica la fecha de creación.</p>}
            {ageError && <p className="text-destructive text-sm">{ageError}</p>}
            <p className="text-muted-foreground text-xs">
              La antigüedad se consulta en RDAP (rdap.org) y los botones externos abren VirusTotal o urlscan.io: solo se envía el
              dominio, y solo si haces clic.
            </p>
            {lastHash && (
              <div className="bg-muted rounded-md p-3 text-xs">
                <p className="mb-1 font-medium">Hash SHA-256 del último PDF descargado:</p>
                <p className="text-muted-foreground font-mono break-all">{lastHash}</p>
              </div>
            )}
          </div>

          <div className="bg-card space-y-3 rounded-lg border p-6">
            <Heading level={4}>Hallazgos</Heading>
            <ul className="space-y-3">
              {sorted.map((f) => {
                const s = SEVERITY[f.severity];
                return (
                  <li key={f.title} className="flex gap-3">
                    <s.icon className={cn('mt-0.5 h-4 w-4 shrink-0', s.color)} />
                    <div>
                      <p className="text-sm font-medium">{f.title}</p>
                      <p className="text-muted-foreground text-sm">{f.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="bg-card space-y-3 rounded-lg border p-6">
            <Heading level={4}>Estructura de la URL</Heading>
            <div className="divide-y rounded-lg border">
              <Row label="Protocolo">{analysis.protocol}</Row>
              {analysis.username && <Row label="Antes de @ (se ignora)">{analysis.username}</Row>}
              <Row label="Host">{analysis.hostname}</Row>
              {analysis.subdomain && <Row label="Subdominio">{analysis.subdomain}</Row>}
              <Row label="Dominio registrado">{analysis.organizationalDomain}</Row>
              {analysis.port && <Row label="Puerto">{analysis.port}</Row>}
              <Row label="Ruta">{analysis.path || '/'}</Row>
              {analysis.fragment && <Row label="Fragmento (#)">{analysis.fragment}</Row>}
            </div>

            {analysis.params.length > 0 && (
              <>
                <p className="pt-2 text-sm font-semibold">Parámetros ({analysis.params.length})</p>
                <div className="divide-y rounded-lg border">
                  {analysis.params.map((p, i) => (
                    <div key={`${p.key}-${i}`} className="grid gap-1 px-3 py-2 sm:grid-cols-[170px_1fr]">
                      <span className="flex flex-wrap items-center gap-1.5 font-mono text-xs font-semibold break-all">
                        {p.key}
                        {p.tracking && <Badge variant="info">rastreo</Badge>}
                        {p.embeddedUrl && <Badge variant="warning">redirección</Badge>}
                      </span>
                      <span className="font-mono text-xs break-all">
                        {p.value}
                        {p.embeddedUrl && <span className="block text-orange-500">→ {p.embeddedUrl}</span>}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="space-y-2 pt-2">
              {analysis.cleanUrl !== analysis.href && (
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">URL sin rastreadores</p>
                    <p className="font-mono text-xs break-all">{analysis.cleanUrl}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => void copy(analysis.cleanUrl, 'clean')} aria-label="Copiar URL limpia">
                    {copied === 'clean' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              )}
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">URL desactivada (para compartir en un reporte)</p>
                  <p className="font-mono text-xs break-all">{analysis.defangedUrl}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => void copy(analysis.defangedUrl, 'defang')} aria-label="Copiar URL desactivada">
                  {copied === 'defang' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
