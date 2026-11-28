'use client';

import { useEffect, useState } from 'react';

import { AlertTriangle, CheckCircle2, Info, Loader2, Search, XCircle } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/herramientas/ui/alert';
import { Badge } from '@/components/herramientas/ui/badge';
import { Button } from '@/components/herramientas/ui/button';
import { Heading } from '@/components/herramientas/ui/heading';
import { Input } from '@/components/herramientas/ui/input';
import { Label } from '@/components/herramientas/ui/label';
import { domainFromInput, isValidDomain } from '@/lib/herramientas/email-domain';
import { cn } from '@/lib/herramientas/utils';

import { checkDomain, type DomainReport, type Status } from '../_lib/email-security';

const STATUS_STYLE: Record<Status, { label: string; badge: 'success' | 'warning' | 'destructive' | 'info'; icon: typeof Info; color: string }> = {
  ok: { label: 'Correcto', badge: 'success', icon: CheckCircle2, color: 'text-green-500' },
  warning: { label: 'Mejorable', badge: 'warning', icon: AlertTriangle, color: 'text-orange-500' },
  danger: { label: 'Riesgo', badge: 'destructive', icon: XCircle, color: 'text-destructive' },
  info: { label: 'Información', badge: 'info', icon: Info, color: 'text-blue-500' },
};

const GRADE_COLOR: Record<DomainReport['grade'], string> = {
  A: 'text-green-500 border-green-500',
  B: 'text-green-600 border-green-600',
  C: 'text-orange-500 border-orange-500',
  D: 'text-orange-600 border-orange-600',
  F: 'text-destructive border-destructive',
};

export function EmailSecurityChecker() {
  const [domainInput, setDomainInput] = useState('');
  const [selector, setSelector] = useState('');
  const [report, setReport] = useState<DomainReport | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (rawDomain: string, rawSelector = selector) => {
    setError(null);
    const domain = domainFromInput(rawDomain);
    if (!domain) {
      setError('Escribe un dominio, por ejemplo ejemplo.com.');
      return;
    }
    if (!isValidDomain(domain)) {
      setError(`"${domain}" no es un dominio válido.`);
      return;
    }
    setDomainInput(domain);
    setReport(null);
    setProgress('Iniciando');
    try {
      const selectors = rawSelector.split(/[\s,]+/).filter(Boolean);
      setReport(await checkDomain(domain, selectors, setProgress));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la consulta DNS.');
    } finally {
      setProgress(null);
    }
  };

  // Permite enlazar desde otras herramientas: /herramientas/seguridad-correo-dominio?dominio=ejemplo.com
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const domain = params.get('dominio');
    const sel = params.get('selector') ?? '';
    if (domain) {
      setSelector(sel);
      void run(domain, sel);
    }
  }, []);

  return (
    <div className="w-full max-w-4xl space-y-6">
      <form
        className="bg-card space-y-5 rounded-lg border p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void run(domainInput);
        }}
      >
        <Heading level={3}>Seguridad del correo de un dominio</Heading>
        <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
          <div className="space-y-2">
            <Label htmlFor="domain-input">Dominio</Label>
            <Input
              id="domain-input"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="ejemplo.com"
              autoComplete="off"
              spellCheck={false}
              data-test="domain-input"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="selector-input">Selector DKIM (opcional)</Label>
            <Input
              id="selector-input"
              value={selector}
              onChange={(e) => setSelector(e.target.value)}
              placeholder="p. ej. s1, google"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
        </div>
        <p className="text-muted-foreground text-xs">
          Las consultas DNS se hacen desde tu navegador con DNS sobre HTTPS (Cloudflare y, si falla, Google). Solo se envían
          los nombres consultados; no se guarda nada.
        </p>
        <Button type="submit" disabled={progress !== null} data-test="check-button">
          {progress !== null ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
          {progress !== null ? `${progress}…` : 'Revisar dominio'}
        </Button>

        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </form>

      {report && (
        <div className="space-y-6" data-test="results">
          <div className="bg-card flex flex-wrap items-center gap-6 rounded-lg border p-6">
            <div
              className={cn(
                'flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 text-4xl font-bold',
                GRADE_COLOR[report.grade],
              )}
              aria-label={`Nota ${report.grade}`}
            >
              {report.grade}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-lg font-semibold break-all">{report.domain}</p>
              <p className="text-muted-foreground text-sm">
                Puntaje {report.score}/100 ·{' '}
                {report.hasMx ? 'recibe correo' : 'no recibe correo (aun así debe protegerse contra la suplantación)'}
              </p>
              <div className="bg-muted mt-2 h-2 w-full overflow-hidden rounded-full">
                <div className="bg-primary h-full rounded-full transition-all" style={{ width: `${report.score}%` }} />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {report.checks.map((check) => {
              const style = STATUS_STYLE[check.status];
              return (
                <div key={check.id} className="bg-card space-y-2 rounded-lg border p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <style.icon className={cn('h-5 w-5', style.color)} />
                      <span className="font-semibold">{check.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {check.maxPoints > 0 && (
                        <span className="text-muted-foreground text-xs">
                          {check.points}/{check.maxPoints} pts
                        </span>
                      )}
                      <Badge variant={style.badge}>{style.label}</Badge>
                    </div>
                  </div>
                  <p className="text-sm">{check.summary}</p>
                  {check.notes.length > 0 && (
                    <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
                      {check.notes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  )}
                  {check.records.length > 0 && (
                    <div className="bg-muted space-y-1 rounded-md p-3">
                      {check.records.map((record) => (
                        <p key={record} className="font-mono text-xs break-all">
                          {record}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-muted-foreground text-xs">
            Para analizar un correo concreto que recibiste de este dominio, usa el{' '}
            <a href="/herramientas/analizador-encabezados-correo" className="text-primary underline underline-offset-2">
              analizador de encabezados de correo
            </a>
            . Para revisar solo el SPF en detalle, el{' '}
            <a href="/herramientas/validador-spf" className="text-primary underline underline-offset-2">
              validador SPF
            </a>
            .
          </p>
        </div>
      )}
    </div>
  );
}
