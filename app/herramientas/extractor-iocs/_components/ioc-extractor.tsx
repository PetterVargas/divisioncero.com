'use client';

import { useMemo, useState } from 'react';

import { Check, Copy, Download, ExternalLink, FileDown, FileUp, Loader2, RotateCcw, ScanText } from 'lucide-react';

import { Badge } from '@/components/herramientas/ui/badge';
import { Button } from '@/components/herramientas/ui/button';
import { Checkbox } from '@/components/herramientas/ui/checkbox';
import { Heading } from '@/components/herramientas/ui/heading';
import { Label } from '@/components/herramientas/ui/label';
import { toast } from '@/components/herramientas/ui/sonner';
import { Textarea } from '@/components/herramientas/ui/textarea';
import { sha256Hex } from '@/lib/herramientas/hash';
import { downloadPdfWithHash } from '@/lib/herramientas/pdf-layout';
import { cn } from '@/lib/herramientas/utils';

import { defang, extractIocs, IOC_TYPES, lookupUrl, SAMPLE_REPORT, toCsv, toJson, type Ioc, type IocType } from '../_lib/iocs';
import { buildIocReportPdf } from '../_lib/report-pdf';

const MAX_INPUT = 2_000_000;

function download(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function IocExtractor() {
  const [input, setInput] = useState('');
  const [iocs, setIocs] = useState<Ioc[] | null>(null);
  const [defanged, setDefanged] = useState(true);
  const [hidePrivate, setHidePrivate] = useState(false);
  const [filter, setFilter] = useState<IocType | 'todos'>('todos');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [analyzedText, setAnalyzedText] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [lastHash, setLastHash] = useState<string | null>(null);

  const run = (text: string) => {
    if (text.length > MAX_INPUT) {
      toast.error('Texto demasiado largo', { description: 'El máximo es de 2 millones de caracteres.' });
      return;
    }
    setIocs(extractIocs(text));
    setAnalyzedText(text);
    setLastHash(null);
    setFilter('todos');
  };

  const visible = useMemo(
    () => (iocs ?? []).filter((i) => (filter === 'todos' || i.type === filter) && !(hidePrivate && i.private)),
    [iocs, filter, hidePrivate],
  );

  const counts = useMemo(() => {
    const map = new Map<IocType, number>();
    for (const i of iocs ?? []) if (!(hidePrivate && i.private)) map.set(i.type, (map.get(i.type) ?? 0) + 1);
    return map;
  }, [iocs, hidePrivate]);

  const show = (ioc: Ioc) => (defanged ? defang(ioc.value, ioc.type) : ioc.value);

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
      toast.success('Copiado al portapapeles');
    } catch {
      toast.error('No se pudo copiar al portapapeles');
    }
  };

  const downloadReport = async () => {
    setIsGeneratingPdf(true);
    try {
      const sourceSha256 = await sha256Hex(new TextEncoder().encode(analyzedText).buffer as ArrayBuffer);
      const pdf = buildIocReportPdf(visible, { defanged, sourceLength: analyzedText.length, sourceSha256 });
      const { hash, filename } = await downloadPdfWithHash(pdf, 'reporte-iocs');
      setLastHash(hash);
      toast.success('PDF descargado', { description: filename });
    } catch (err) {
      toast.error('Error al generar el PDF', { description: err instanceof Error ? err.message : 'Error desconocido' });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.slice(0, MAX_INPUT).text();
    setInput(text);
    run(text);
  };

  return (
    <div className="w-full max-w-5xl space-y-6">
      <div className="bg-card space-y-5 rounded-lg border p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading level={3}>Extractor de IOCs</Heading>
          {(input || iocs) && (
            <Button
              variant="outline"
              onClick={() => {
                setInput('');
                setIocs(null);
              }}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Limpiar
            </Button>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="ioc-input">Texto a analizar</Label>
          <Textarea
            id="ioc-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pega un informe de amenazas, un correo, un log o cualquier texto con indicadores…"
            className="min-h-[220px] font-mono text-xs"
            spellCheck={false}
            data-test="ioc-input"
          />
          <p className="text-muted-foreground text-xs">
            Reconoce indicadores desactivados como <code>hxxp://</code>, <code>[.]</code> o <code>[@]</code>. El texto se
            procesa en tu navegador y no se envía a ningún servidor.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => run(input)} disabled={!input.trim()} data-test="extract-button">
            <ScanText className="mr-2 h-4 w-4" />
            Extraer indicadores
          </Button>
          <Button variant="outline" asChild>
            <label className="cursor-pointer">
              <FileUp className="mr-2 h-4 w-4" />
              Cargar archivo de texto
              <input
                type="file"
                accept=".txt,.log,.csv,.json,.eml,.md,.html,.xml,text/*"
                className="hidden"
                onChange={(e) => {
                  void loadFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setInput(SAMPLE_REPORT);
              run(SAMPLE_REPORT);
            }}
          >
            Ver un ejemplo
          </Button>
        </div>
      </div>

      {iocs && (
        <div className="bg-card space-y-5 rounded-lg border p-6" data-test="results">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Heading level={4}>
              {iocs.length === 0 ? 'No se encontraron indicadores' : `${visible.length} indicadores`}
            </Heading>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Checkbox id="defang" checked={defanged} onCheckedChange={(v) => setDefanged(v === true)} />
                <Label htmlFor="defang" className="text-sm">
                  Mostrar desactivados (defang)
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="hide-private" checked={hidePrivate} onCheckedChange={(v) => setHidePrivate(v === true)} />
                <Label htmlFor="hide-private" className="text-sm">
                  Ocultar IPs privadas
                </Label>
              </div>
            </div>
          </div>

          {iocs.length > 0 && (
            <>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant={filter === 'todos' ? 'default' : 'outline'} onClick={() => setFilter('todos')}>
                  Todos
                </Button>
                {IOC_TYPES.filter((t) => counts.get(t.type)).map((t) => (
                  <Button
                    key={t.type}
                    size="sm"
                    variant={filter === t.type ? 'default' : 'outline'}
                    onClick={() => setFilter(t.type)}
                  >
                    {t.label} ({counts.get(t.type)})
                  </Button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => void downloadReport()} disabled={isGeneratingPdf} data-test="download-pdf">
                  {isGeneratingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                  Descargar reporte PDF
                </Button>
                <Button size="sm" variant="outline" onClick={() => void copy(visible.map(show).join('\n'), 'all')}>
                  {copiedKey === 'all' ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                  Copiar lista
                </Button>
                <Button size="sm" variant="outline" onClick={() => download(toCsv(visible, defanged), 'iocs.csv', 'text/csv')}>
                  <Download className="mr-2 h-4 w-4" />
                  CSV
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => download(toJson(visible, defanged), 'iocs.json', 'application/json')}
                >
                  <Download className="mr-2 h-4 w-4" />
                  JSON
                </Button>
              </div>

              {lastHash && (
                <div className="bg-muted rounded-md p-3 text-xs">
                  <p className="mb-1 font-medium">Hash SHA-256 del último PDF descargado:</p>
                  <p className="text-muted-foreground font-mono break-all">{lastHash}</p>
                </div>
              )}

              <div className="divide-y rounded-lg border">
                {visible.map((ioc) => {
                  const key = `${ioc.type}:${ioc.value}`;
                  const href = lookupUrl(ioc);
                  return (
                    <div key={key} className="flex flex-wrap items-center gap-2 px-3 py-2">
                      <Badge variant="outline" className="w-20 shrink-0 justify-center uppercase">
                        {IOC_TYPES.find((t) => t.type === ioc.type)?.label ?? ioc.type}
                      </Badge>
                      <span className={cn('min-w-0 flex-1 font-mono text-xs break-all', ioc.private && 'text-muted-foreground')}>
                        {show(ioc)}
                      </span>
                      {ioc.private && <Badge variant="secondary">privada</Badge>}
                      {ioc.count > 1 && <span className="text-muted-foreground text-xs">×{ioc.count}</span>}
                      <Button size="sm" variant="ghost" onClick={() => void copy(show(ioc), key)} aria-label="Copiar">
                        {copiedKey === key ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                      {href && (
                        <Button size="sm" variant="ghost" asChild>
                          <a href={href} target="_blank" rel="noopener noreferrer" title="Consultar en un servicio externo">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-muted-foreground text-xs">
                El botón <ExternalLink className="inline h-3 w-3" /> abre el indicador en VirusTotal, NVD o MITRE ATT&CK. Solo
                se envía si haces clic.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
