'use client';

import { useMemo, useState } from 'react';

import { AlertTriangle, Check, ChevronDown, Copy, FileDown, Loader2, RotateCcw } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/herramientas/ui/alert';
import { Button } from '@/components/herramientas/ui/button';
import { Heading } from '@/components/herramientas/ui/heading';
import { Input } from '@/components/herramientas/ui/input';
import { Label } from '@/components/herramientas/ui/label';
import { toast } from '@/components/herramientas/ui/sonner';
import { downloadPdfWithHash } from '@/lib/herramientas/pdf-layout';
import { cn } from '@/lib/herramientas/utils';

import {
  calculate,
  DEFAULT_VECTOR,
  METRICS,
  parseVector,
  PRESETS,
  SEVERITY_COLOR,
  severityOf,
  toVectorString,
  type MetricDef,
  type Vector,
} from '../_lib/cvss';
import { calculateV4, DEFAULT_V4, METRICS_V4, PRESETS_V4, toVectorStringV4, validateV4 } from '../_lib/cvss4';
import { buildCvssReportPdf } from '../_lib/report-pdf';

type Version = '3.1' | '4.0';
type AnyDef = Omit<MetricDef, 'group'> & { group: string };

const GROUPS: Record<Version, { id: string; label: string; optional: boolean }[]> = {
  '3.1': [
    { id: 'base', label: 'Métricas base', optional: false },
    { id: 'temporal', label: 'Métricas temporales', optional: true },
    { id: 'ambiental', label: 'Métricas ambientales', optional: true },
  ],
  '4.0': [
    { id: 'base', label: 'Métricas base', optional: false },
    { id: 'amenaza', label: 'Métricas de amenaza', optional: true },
    { id: 'ambiental', label: 'Métricas ambientales', optional: true },
    { id: 'suplementaria', label: 'Métricas suplementarias (no cambian el puntaje)', optional: true },
  ],
};

const DEFS: Record<Version, AnyDef[]> = { '3.1': METRICS, '4.0': METRICS_V4 };
const DEFAULTS: Record<Version, Vector> = { '3.1': DEFAULT_VECTOR, '4.0': DEFAULT_V4 };
const PRESET_LIST: Record<Version, { label: string; vector: string }[]> = { '3.1': PRESETS, '4.0': PRESETS_V4 };

function ScoreBox({ label, score, sublabel }: { label: string; score: number; sublabel?: string }) {
  const severity = severityOf(score);
  return (
    <div className={cn('flex flex-col items-center rounded-lg border-2 p-4', SEVERITY_COLOR[severity])}>
      <span className="text-muted-foreground text-xs font-medium">{label}</span>
      <span className="text-4xl font-bold">{score.toFixed(1)}</span>
      <span className="text-sm font-semibold">{severity}</span>
      {sublabel && <span className="text-muted-foreground font-mono text-[10px]">{sublabel}</span>}
    </div>
  );
}

function MetricPicker({ def, value, onChange }: { def: AnyDef; value: string; onChange: (v: string) => void }) {
  const selected = def.options.find((o) => o.value === value);
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="text-sm font-semibold">
          {def.name} <span className="text-muted-foreground font-mono text-xs">({def.key})</span>
        </span>
        <span className="text-muted-foreground text-xs">{def.description}</span>
      </div>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={def.name}>
        {def.options.map((o) => (
          <Button
            key={o.value}
            type="button"
            size="sm"
            role="radio"
            aria-checked={o.value === value}
            variant={o.value === value ? 'default' : 'outline'}
            onClick={() => onChange(o.value)}
            title={o.description}
          >
            {o.label}
          </Button>
        ))}
      </div>
      {selected && <p className="text-muted-foreground text-xs">{selected.description}</p>}
    </div>
  );
}

export function CvssCalculator() {
  const [version, setVersion] = useState<Version>('4.0');
  const [vectors, setVectors] = useState<Record<Version, Vector>>({
    '3.1': { ...DEFAULT_VECTOR, ...parseVector(PRESETS[0].vector).vector },
    '4.0': validateV4(parseVector(PRESETS_V4[0].vector).vector),
  });
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [vectorInput, setVectorInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [copied, setCopied] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [lastHash, setLastHash] = useState<string | null>(null);

  const vector = vectors[version];
  const defs = DEFS[version];

  const result = useMemo(() => {
    if (version === '3.1') {
      const s = calculate(vectors['3.1']);
      return {
        vectorString: toVectorString(vectors['3.1']),
        main: { label: 'Puntaje base', score: s.base, sublabel: undefined as string | undefined },
        extra: [
          ...(s.hasTemporal ? [{ label: 'Temporal', score: s.temporal }] : []),
          ...(s.hasEnvironmental ? [{ label: 'Ambiental', score: s.environmental }] : []),
        ],
        detail: `Impacto: ${s.impact.toFixed(1)} · Explotabilidad: ${s.exploitability.toFixed(1)}`,
        pdfScores: [
          ['Puntaje base', `${s.base.toFixed(1)} (${severityOf(s.base)})`],
          ['Subpuntaje de impacto', s.impact.toFixed(1)],
          ['Subpuntaje de explotabilidad', s.exploitability.toFixed(1)],
          ...(s.hasTemporal ? [['Puntaje temporal', `${s.temporal.toFixed(1)} (${severityOf(s.temporal)})`]] : []),
          ...(s.hasEnvironmental ? [['Puntaje ambiental', `${s.environmental.toFixed(1)} (${severityOf(s.environmental)})`]] : []),
        ] as [string, string][],
      };
    }
    const s = calculateV4(vectors['4.0']);
    const adjusted = s.nomenclature !== 'CVSS-B';
    return {
      vectorString: toVectorStringV4(vectors['4.0']),
      main: { label: 'Puntaje CVSS 4.0', score: s.score, sublabel: s.nomenclature },
      extra: adjusted ? [{ label: 'Solo base', score: s.base }] : [],
      detail: adjusted
        ? `${s.nomenclature}: base${s.hasThreat ? ' + amenaza' : ''}${s.hasEnvironmental ? ' + ambiental' : ''}.`
        : 'CVSS-B: solo métricas base.',
      pdfScores: [
        [`Puntaje ${s.nomenclature}`, `${s.score.toFixed(1)} (${severityOf(s.score)})`],
        ...(adjusted ? [['Puntaje CVSS-B (solo base)', `${s.base.toFixed(1)} (${severityOf(s.base)})`]] : []),
      ] as [string, string][],
    };
  }, [version, vectors]);

  const set = (key: string, value: string) => {
    setVectors((all) => ({ ...all, [version]: { ...all[version], [key]: value } }));
    setLastHash(null);
  };

  const applyVector = (text: string) => {
    setInputError(null);
    try {
      const parsed = parseVector(text);
      const target: Version = parsed.version === '4.0' ? '4.0' : '3.1';
      const next = target === '4.0' ? validateV4(parsed.vector) : parsed.vector;
      setVectors((all) => ({ ...all, [target]: next }));
      setVersion(target);
      // Abre los grupos opcionales que tienen métricas definidas.
      setOpen(
        Object.fromEntries(
          GROUPS[target].filter((g) => g.optional).map((g) => [`${target}-${g.id}`, DEFS[target].some((d) => d.group === g.id && next[d.key] !== 'X')]),
        ),
      );
      setLastHash(null);
      if (parsed.version === '3.0') toast.info('Vector CVSS 3.0 convertido a 3.1', { description: 'Las métricas son las mismas.' });
    } catch (err) {
      setInputError(err instanceof Error ? err.message : 'Vector inválido');
    }
  };

  const copyVector = async () => {
    try {
      await navigator.clipboard.writeText(result.vectorString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('No se pudo copiar al portapapeles');
    }
  };

  const downloadReport = async () => {
    setIsGeneratingPdf(true);
    try {
      const pdf = buildCvssReportPdf({
        version,
        title: title.trim(),
        vectorString: result.vectorString,
        scores: result.pdfScores,
        vector,
        groups: GROUPS[version].map((g) => ({ label: g.label, defs: defs.filter((d) => d.group === g.id) })),
      });
      const { hash, filename } = await downloadPdfWithHash(pdf, `reporte-cvss-${version.replace('.', '')}`);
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
      <div className="bg-card space-y-4 rounded-lg border p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading level={3}>Calculadora CVSS</Heading>
          <div className="bg-muted inline-flex rounded-md p-1" role="radiogroup" aria-label="Versión de CVSS">
            {(['4.0', '3.1'] as const).map((v) => (
              <Button
                key={v}
                size="sm"
                role="radio"
                aria-checked={version === v}
                variant={version === v ? 'default' : 'ghost'}
                onClick={() => {
                  setVersion(v);
                  setLastHash(null);
                }}
                data-test={`version-${v}`}
              >
                CVSS {v}
              </Button>
            ))}
          </div>
        </div>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            applyVector(vectorInput);
          }}
        >
          <Label htmlFor="vector-input">Pegar un vector existente (3.0, 3.1 o 4.0)</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="vector-input"
              value={vectorInput}
              onChange={(e) => setVectorInput(e.target.value)}
              placeholder="CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N"
              className="font-mono text-xs"
              spellCheck={false}
              data-test="vector-input"
            />
            <Button type="submit" variant="outline">
              Interpretar
            </Button>
          </div>
          {inputError && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{inputError}</AlertDescription>
            </Alert>
          )}
        </form>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground text-xs">Ejemplos:</span>
          {PRESET_LIST[version].map((p) => (
            <Button key={p.label} size="sm" variant="ghost" onClick={() => applyVector(p.vector)}>
              {p.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="bg-card space-y-5 rounded-lg border p-6">
          {GROUPS[version].map((g) => {
            const key = `${version}-${g.id}`;
            const pickers = defs
              .filter((d) => d.group === g.id)
              .map((def) => <MetricPicker key={def.key} def={def} value={vector[def.key] ?? 'X'} onChange={(v) => set(def.key, v)} />);
            if (!g.optional) {
              return (
                <div key={key} className="space-y-5">
                  <Heading level={4}>{g.label}</Heading>
                  {pickers}
                </div>
              );
            }
            return (
              <div key={key} className="space-y-5">
                <button
                  type="button"
                  className="flex w-full items-center justify-between border-t pt-4 text-left font-semibold"
                  onClick={() => setOpen((o) => ({ ...o, [key]: !o[key] }))}
                  aria-expanded={Boolean(open[key])}
                >
                  {g.label}
                  <ChevronDown className={cn('h-4 w-4 transition-transform', open[key] && 'rotate-180')} />
                </button>
                {open[key] && pickers}
              </div>
            );
          })}
        </div>

        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="bg-card space-y-4 rounded-lg border p-5" data-test="scores">
            <ScoreBox label={result.main.label} score={result.main.score} sublabel={result.main.sublabel} />
            {result.extra.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {result.extra.map((e) => (
                  <ScoreBox key={e.label} label={e.label} score={e.score} />
                ))}
              </div>
            )}
            <p className="text-muted-foreground text-xs">{result.detail}</p>
            <div className="bg-muted flex items-start gap-2 rounded-md p-2">
              <p className="min-w-0 flex-1 font-mono text-xs break-all" data-test="vector-string">
                {result.vectorString}
              </p>
              <Button size="sm" variant="ghost" onClick={() => void copyVector()} aria-label="Copiar vector">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vuln-title" className="text-xs">
                Nombre de la vulnerabilidad (para el reporte)
              </Label>
              <Input id="vuln-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="p. ej. CVE-2026-12345" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void downloadReport()} disabled={isGeneratingPdf} data-test="download-pdf">
                {isGeneratingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                Reporte PDF
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setVectors((all) => ({ ...all, [version]: DEFAULTS[version] }));
                  setLastHash(null);
                }}
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Reiniciar
              </Button>
            </div>
            {lastHash && (
              <div className="bg-muted rounded-md p-2 text-xs">
                <p className="mb-1 font-medium">SHA-256 del último PDF:</p>
                <p className="text-muted-foreground font-mono break-all">{lastHash}</p>
              </div>
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            0 Ninguna · 0,1–3,9 Baja · 4,0–6,9 Media · 7,0–8,9 Alta · 9,0–10 Crítica. Se calcula en tu navegador según las
            especificaciones de FIRST.
          </p>
        </div>
      </div>
    </div>
  );
}

