'use client';

import { useMemo, useState } from 'react';

import { AlertTriangle, CheckCircle2, Download, FileDown, Loader2, XCircle } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/herramientas/ui/alert';
import { Button } from '@/components/herramientas/ui/button';
import { Heading } from '@/components/herramientas/ui/heading';
import { Input } from '@/components/herramientas/ui/input';
import { Label } from '@/components/herramientas/ui/label';
import { toast } from '@/components/herramientas/ui/sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/herramientas/ui/tabs';
import { Textarea } from '@/components/herramientas/ui/textarea';
import { downloadPdfWithHash } from '@/lib/herramientas/pdf-layout';

import {
  contains,
  formatCount,
  formatIp,
  formatNetwork,
  networkInfo,
  parseIp,
  parseNetwork,
  rangeToCidrs,
  splitNetwork,
  type Network,
} from '../_lib/cidr';
import { buildSubnetReportPdf } from '../_lib/report-pdf';

function Row({ label, value }: { label: string; value: string | null }) {
  if (value === null) return null;
  return (
    <div className="grid gap-1 px-3 py-2 sm:grid-cols-[180px_1fr]">
      <span className="text-muted-foreground text-sm">{label}</span>
      <span className="font-mono text-sm break-all">{value}</span>
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <AlertTriangle className="h-4 w-4" />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

function safe<T>(fn: () => T): { value: T; error: null } | { value: null; error: string } {
  try {
    return { value: fn(), error: null };
  } catch (err) {
    return { value: null, error: err instanceof Error ? err.message : 'Entrada inválida' };
  }
}

export function SubnetCalculator() {
  const [cidrInput, setCidrInput] = useState('192.168.1.130/24');
  const [newPrefix, setNewPrefix] = useState('');
  const [rangeStart, setRangeStart] = useState('192.168.1.10');
  const [rangeEnd, setRangeEnd] = useState('192.168.1.20');
  const [networksInput, setNetworksInput] = useState('10.0.0.0/8\n172.16.0.0/12\n192.168.0.0/16');
  const [ipToCheck, setIpToCheck] = useState('172.20.5.4');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [lastHash, setLastHash] = useState<string | null>(null);

  const calc = useMemo(
    () =>
      safe(() => {
        const { ip, net } = parseNetwork(cidrInput);
        return { info: networkInfo(ip, net), net };
      }),
    [cidrInput],
  );

  const split = useMemo(() => {
    if (!calc.value || !newPrefix.trim()) return null;
    return safe(() => splitNetwork(calc.value.net, Number(newPrefix.replace('/', '')), 1024));
  }, [calc.value, newPrefix]);

  const range = useMemo(
    () =>
      safe(() => {
        const a = parseIp(rangeStart);
        const b = parseIp(rangeEnd);
        if (!a) throw new Error(`"${rangeStart}" no es una IP válida.`);
        if (!b) throw new Error(`"${rangeEnd}" no es una IP válida.`);
        return rangeToCidrs(a, b);
      }),
    [rangeStart, rangeEnd],
  );

  const membership = useMemo(
    () =>
      safe(() => {
        const ip = parseIp(ipToCheck);
        if (!ip) throw new Error(`"${ipToCheck}" no es una IP válida.`);
        const lines = networksInput.split(/[\n,;]+/).map((l) => l.trim()).filter(Boolean);
        return lines.map((line) => {
          const parsed = safe(() => parseNetwork(line).net);
          return { line, net: parsed.value, error: parsed.error, match: parsed.value ? contains(parsed.value, ip) : false };
        });
      }),
    [ipToCheck, networksInput],
  );

  const prefixOptions = calc.value
    ? Array.from({ length: Math.min(calc.value.info.version === 4 ? 32 : 128, calc.value.net.prefix + 16) - calc.value.net.prefix }, (_, i) => calc.value!.net.prefix + i + 1)
    : [];

  const downloadReport = async () => {
    if (!calc.value) return;
    setIsGeneratingPdf(true);
    try {
      const pdf = buildSubnetReportPdf(calc.value.info, split?.value ?? null);
      const { hash, filename } = await downloadPdfWithHash(pdf, 'reporte-subred');
      setLastHash(hash);
      toast.success('PDF descargado', { description: filename });
    } catch (err) {
      toast.error('Error al generar el PDF', { description: err instanceof Error ? err.message : 'Error desconocido' });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const downloadList = (nets: Network[], name: string) => {
    const url = URL.createObjectURL(new Blob([nets.map(formatNetwork).join('\n')], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-4xl">
      <Tabs defaultValue="calcular" className="space-y-6">
        <TabsList className="flex h-auto w-full flex-wrap">
          <TabsTrigger value="calcular">Calcular red</TabsTrigger>
          <TabsTrigger value="rango">Rango → CIDR</TabsTrigger>
          <TabsTrigger value="pertenencia">¿La IP está en la red?</TabsTrigger>
        </TabsList>

        <TabsContent value="calcular" className="space-y-6">
          <div className="bg-card space-y-4 rounded-lg border p-6">
            <Heading level={3}>Calcular red</Heading>
            <div className="space-y-2">
              <Label htmlFor="cidr-input">IP con prefijo o máscara</Label>
              <Input
                id="cidr-input"
                value={cidrInput}
                onChange={(e) => {
                  setCidrInput(e.target.value);
                  setNewPrefix('');
                  setLastHash(null);
                }}
                placeholder="192.168.1.0/24, 10.0.0.1 255.255.255.0 o 2001:db8::/48"
                className="font-mono"
                spellCheck={false}
                data-test="cidr-input"
              />
            </div>
            {calc.error && <ErrorBox message={calc.error} />}
          </div>

          {calc.value && (
            <>
              <div className="bg-card space-y-3 rounded-lg border p-6" data-test="network-info">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Heading level={4}>{calc.value.info.cidr}</Heading>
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
                <div className="divide-y rounded-lg border">
                  <Row label="Tipo de dirección" value={calc.value.info.type} />
                  <Row label="Dirección de red" value={calc.value.info.network} />
                  <Row label="Máscara" value={calc.value.info.netmask} />
                  <Row label="Wildcard" value={calc.value.info.wildcard} />
                  <Row label="Máscara en binario" value={calc.value.info.binaryMask} />
                  <Row label="Broadcast" value={calc.value.info.broadcast} />
                  <Row label="Primer host" value={calc.value.info.firstHost} />
                  <Row label="Último host" value={calc.value.info.lastHost} />
                  <Row label="Total de direcciones" value={formatCount(calc.value.info.totalAddresses)} />
                  <Row label="Hosts utilizables" value={formatCount(calc.value.info.usableHosts)} />
                  <Row label="IPv6 expandida" value={calc.value.info.expanded} />
                </div>
              </div>

              <div className="bg-card space-y-4 rounded-lg border p-6">
                <Heading level={4}>Dividir en subredes</Heading>
                <div className="flex flex-wrap items-center gap-2">
                  <Label htmlFor="new-prefix" className="text-sm">
                    Nuevo prefijo
                  </Label>
                  <select
                    id="new-prefix"
                    value={newPrefix}
                    onChange={(e) => setNewPrefix(e.target.value)}
                    className="border-input bg-background h-9 rounded-md border px-2 text-sm"
                  >
                    <option value="">Elegir…</option>
                    {prefixOptions.map((p) => (
                      <option key={p} value={p}>
                        /{p} ({formatCount(1n << BigInt(p - calc.value!.net.prefix))} subredes)
                      </option>
                    ))}
                  </select>
                </div>
                {split?.error && <ErrorBox message={split.error} />}
                {split?.value && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-muted-foreground text-sm">
                        {formatCount(split.value.total)} subredes
                        {BigInt(split.value.subnets.length) < split.value.total && ` (se muestran las primeras ${split.value.subnets.length})`}
                      </p>
                      <Button size="sm" variant="outline" onClick={() => downloadList(split.value!.subnets, 'subredes.txt')}>
                        <Download className="mr-2 h-4 w-4" />
                        Descargar lista
                      </Button>
                    </div>
                    <div className="grid max-h-80 gap-1 overflow-y-auto rounded-lg border p-3 font-mono text-xs sm:grid-cols-2 lg:grid-cols-3">
                      {split.value.subnets.map((n) => (
                        <span key={formatNetwork(n)}>{formatNetwork(n)}</span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="rango" className="space-y-6">
          <div className="bg-card space-y-4 rounded-lg border p-6">
            <Heading level={3}>Convertir un rango a bloques CIDR</Heading>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="range-start">IP inicial</Label>
                <Input id="range-start" value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} className="font-mono" spellCheck={false} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="range-end">IP final</Label>
                <Input id="range-end" value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} className="font-mono" spellCheck={false} />
              </div>
            </div>
            {range.error && <ErrorBox message={range.error} />}
            {range.value && (
              <>
                <p className="text-muted-foreground text-sm">
                  {range.value.length} bloque{range.value.length > 1 ? 's' : ''} cubren exactamente el rango (útil para reglas de
                  firewall, listas de acceso o registros SPF).
                </p>
                <Textarea readOnly value={range.value.map(formatNetwork).join('\n')} className="min-h-[120px] font-mono text-xs" />
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="pertenencia" className="space-y-6">
          <div className="bg-card space-y-4 rounded-lg border p-6">
            <Heading level={3}>¿La IP está en alguna de estas redes?</Heading>
            <div className="space-y-2">
              <Label htmlFor="ip-check">IP</Label>
              <Input id="ip-check" value={ipToCheck} onChange={(e) => setIpToCheck(e.target.value)} className="font-mono" spellCheck={false} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="networks">Redes (una por línea)</Label>
              <Textarea
                id="networks"
                value={networksInput}
                onChange={(e) => setNetworksInput(e.target.value)}
                className="min-h-[120px] font-mono text-xs"
                spellCheck={false}
              />
            </div>
            {membership.error && <ErrorBox message={membership.error} />}
            {membership.value && (
              <div className="divide-y rounded-lg border">
                {membership.value.map((m, i) => (
                  <div key={`${m.line}-${i}`} className="flex items-center gap-2 px-3 py-2 text-sm">
                    {m.error ? (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-orange-500" />
                    ) : m.match ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-green-500" />
                    ) : (
                      <XCircle className="text-muted-foreground h-4 w-4 shrink-0" />
                    )}
                    <span className="font-mono text-xs">{m.net ? formatNetwork(m.net) : m.line}</span>
                    <span className="text-muted-foreground text-xs">
                      {m.error ?? (m.match ? 'contiene la IP' : 'no la contiene')}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {membership.value && (
              <p className="text-sm font-medium">
                {membership.value.some((m) => m.match)
                  ? `${formatIp(parseIp(ipToCheck)!.version, parseIp(ipToCheck)!.value)} pertenece a ${membership.value.filter((m) => m.match).length} de las redes.`
                  : 'La IP no pertenece a ninguna de las redes.'}
              </p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
