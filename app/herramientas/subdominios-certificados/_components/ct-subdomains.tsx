'use client';

import { useMemo, useRef, useState } from 'react';

import { AlertTriangle, Download, FileDown, Loader2, Network, Search, X } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/herramientas/ui/alert';
import { Badge } from '@/components/herramientas/ui/badge';
import { Button } from '@/components/herramientas/ui/button';
import { Checkbox } from '@/components/herramientas/ui/checkbox';
import { Heading } from '@/components/herramientas/ui/heading';
import { Input } from '@/components/herramientas/ui/input';
import { Label } from '@/components/herramientas/ui/label';
import { toast } from '@/components/herramientas/ui/sonner';
import { domainFromInput, isValidDomain } from '@/lib/herramientas/email-domain';
import { downloadPdfWithHash } from '@/lib/herramientas/pdf-layout';
import { cn } from '@/lib/herramientas/utils';

import { aggregate, fetchCertificates, resolveNames, toCsv, type CtResult } from '../_lib/ct';
import { buildCtReportPdf } from '../_lib/report-pdf';

const MAX_RESOLVE = 300;

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function CtSubdomains() {
  const [input, setInput] = useState('');
  const [onlyValid, setOnlyValid] = useState(false);
  const [result, setResult] = useState<CtResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [onlyActive, setOnlyActive] = useState(false);
  const [resolving, setResolving] = useState<{ done: number; total: number } | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [lastHash, setLastHash] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const run = async () => {
    setError(null);
    const domain = domainFromInput(input);
    if (!isValidDomain(domain)) {
      setError('Escribe un dominio válido, por ejemplo ejemplo.com.');
      return;
    }
    setInput(domain);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timer = setTimeout(() => controller.abort(), 90000);
    setLoading(true);
    setResult(null);
    setLastHash(null);
    try {
      const entries = await fetchCertificates(domain, onlyValid, controller.signal);
      setResult(aggregate(domain, entries));
    } catch (err) {
      setError(
        controller.signal.aborted
          ? 'crt.sh no respondió a tiempo. Suele pasar con dominios con muchos certificados o cuando el servicio está saturado: intenta de nuevo o marca "solo certificados vigentes".'
          : `No se pudo consultar crt.sh: ${err instanceof Error ? err.message : 'error desconocido'}. Es un servicio gratuito que a veces se satura; intenta en unos minutos.`,
      );
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  const resolveAll = async () => {
    if (!result) return;
    const names = result.subdomains.filter((s) => !s.wildcard && s.resolves === undefined).map((s) => s.name).slice(0, MAX_RESOLVE);
    if (!names.length) return;
    setResolving({ done: 0, total: names.length });
    const updates = new Map<string, string[]>();
    await resolveNames(names, (name, ips) => {
      updates.set(name, ips);
      setResolving((r) => (r ? { ...r, done: r.done + 1 } : r));
    });
    setResult((r) =>
      r && {
        ...r,
        subdomains: r.subdomains.map((s) =>
          !s.wildcard && updates.has(s.name) ? { ...s, resolves: updates.get(s.name)!.length > 0, ips: updates.get(s.name) } : s,
        ),
      },
    );
    setResolving(null);
  };

  const visible = useMemo(() => {
    if (!result) return [];
    const q = filter.trim().toLowerCase();
    return result.subdomains.filter((s) => (!q || s.name.includes(q)) && (!onlyActive || s.active));
  }, [result, filter, onlyActive]);

  const downloadCsv = () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([toCsv(result)], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `subdominios-${result.domain}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadReport = async () => {
    if (!result) return;
    setIsGeneratingPdf(true);
    try {
      const { hash, filename } = await downloadPdfWithHash(buildCtReportPdf(result, onlyValid), `reporte-subdominios-${result.domain}`);
      setLastHash(hash);
      toast.success('PDF descargado', { description: filename });
    } catch (err) {
      toast.error('Error al generar el PDF', { description: err instanceof Error ? err.message : 'Error desconocido' });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="w-full max-w-5xl space-y-6">
      <form
        className="bg-card space-y-5 rounded-lg border p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <Heading level={3}>Subdominios por Certificate Transparency</Heading>
        <div className="space-y-2">
          <Label htmlFor="ct-domain">Dominio</Label>
          <Input
            id="ct-domain"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="ejemplo.com"
            autoComplete="off"
            spellCheck={false}
            data-test="domain-input"
          />
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="only-valid" checked={onlyValid} onCheckedChange={(v) => setOnlyValid(v === true)} />
          <Label htmlFor="only-valid" className="text-sm">
            Solo certificados vigentes (más rápido en dominios grandes)
          </Label>
        </div>
        <p className="text-muted-foreground text-xs">
          La consulta va desde tu navegador a crt.sh, un servicio público y gratuito que puede tardar hasta un minuto. Solo se
          envía el dominio.
        </p>
        <div className="flex gap-2">
          <Button type="submit" disabled={loading || !input.trim()} data-test="search-button">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
            {loading ? 'Consultando crt.sh…' : 'Buscar subdominios'}
          </Button>
          {loading && (
            <Button type="button" variant="outline" onClick={() => abortRef.current?.abort()}>
              <X className="mr-2 h-4 w-4" />
              Cancelar
            </Button>
          )}
        </div>
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </form>

      {result && (
        <div className="space-y-6" data-test="results">
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              ['Nombres', result.subdomains.length],
              ['Certificados', result.totalCertificates],
              ['Con certificado vigente', result.subdomains.filter((s) => s.active).length],
              ['Comodines (*.)', result.subdomains.filter((s) => s.wildcard).length],
            ].map(([label, value]) => (
              <div key={label} className="bg-card rounded-lg border p-4 text-center">
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-muted-foreground text-xs">{label}</p>
              </div>
            ))}
          </div>

          <div className="bg-card space-y-4 rounded-lg border p-6">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void downloadReport()} disabled={isGeneratingPdf} data-test="download-pdf">
                {isGeneratingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                Descargar reporte PDF
              </Button>
              <Button size="sm" variant="outline" onClick={downloadCsv}>
                <Download className="mr-2 h-4 w-4" />
                CSV
              </Button>
              <Button size="sm" variant="outline" onClick={() => void resolveAll()} disabled={resolving !== null}>
                {resolving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Network className="mr-2 h-4 w-4" />}
                {resolving ? `Resolviendo ${resolving.done}/${resolving.total}` : 'Comprobar cuáles resuelven en DNS'}
              </Button>
            </div>
            {lastHash && (
              <div className="bg-muted rounded-md p-3 text-xs">
                <p className="mb-1 font-medium">Hash SHA-256 del último PDF descargado:</p>
                <p className="text-muted-foreground font-mono break-all">{lastHash}</p>
              </div>
            )}
            {result.issuers.length > 0 && (
              <p className="text-muted-foreground text-xs">
                Emisores: {result.issuers.slice(0, 6).map((i) => `${i.name} (${i.count})`).join(' · ')}
              </p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filtrar nombres…" className="sm:max-w-xs" />
              <div className="flex items-center gap-2">
                <Checkbox id="only-active" checked={onlyActive} onCheckedChange={(v) => setOnlyActive(v === true)} />
                <Label htmlFor="only-active" className="text-sm">
                  Solo con certificado vigente
                </Label>
              </div>
            </div>

            {result.subdomains.length === 0 ? (
              <p className="text-muted-foreground text-sm">No hay certificados públicos para este dominio.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted-foreground border-b text-xs">
                    <tr>
                      <th className="py-2 pr-3">Nombre</th>
                      <th className="py-2 pr-3">Cert.</th>
                      <th className="py-2 pr-3">Primer certificado</th>
                      <th className="py-2 pr-3">Último vencimiento</th>
                      <th className="py-2">DNS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {visible.map((s) => (
                      <tr key={`${s.wildcard ? '*' : ''}${s.name}`} className="align-top">
                        <td className="py-2 pr-3 font-mono text-xs break-all">
                          {s.wildcard && <span className="text-muted-foreground">*.</span>}
                          {s.name}
                          {s.active && (
                            <Badge variant="success" className="ml-2">
                              vigente
                            </Badge>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-xs">{s.certificates}</td>
                        <td className="py-2 pr-3 text-xs whitespace-nowrap">{formatDate(s.firstSeen)}</td>
                        <td className={cn('py-2 pr-3 text-xs whitespace-nowrap', !s.active && 'text-muted-foreground')}>
                          {formatDate(s.lastSeen)}
                        </td>
                        <td className="py-2 font-mono text-xs">
                          {s.wildcard ? (
                            <span className="text-muted-foreground">comodín</span>
                          ) : s.resolves === undefined ? (
                            '—'
                          ) : s.resolves ? (
                            <span className="text-green-600">{(s.ips ?? []).slice(0, 2).join(' ')}</span>
                          ) : (
                            <span className="text-orange-500">no resuelve</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-muted-foreground text-xs">
              Los nombres que ya no resuelven pero tuvieron certificado pueden ser servicios olvidados: revisa que sus registros
              DNS no apunten a servicios externos dados de baja (riesgo de toma de subdominio). La comprobación DNS usa DNS sobre
              HTTPS de Cloudflare y Google, hasta {MAX_RESOLVE} nombres.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
