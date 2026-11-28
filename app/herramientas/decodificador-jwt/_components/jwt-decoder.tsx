'use client';

import { useMemo, useState } from 'react';

import { AlertTriangle, CheckCircle2, Info, KeyRound, Loader2, ShieldCheck, ShieldX, XCircle } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/herramientas/ui/alert';
import { Badge } from '@/components/herramientas/ui/badge';
import { Button } from '@/components/herramientas/ui/button';
import { Checkbox } from '@/components/herramientas/ui/checkbox';
import { Heading } from '@/components/herramientas/ui/heading';
import { Label } from '@/components/herramientas/ui/label';
import { Textarea } from '@/components/herramientas/ui/textarea';
import { cn } from '@/lib/herramientas/utils';

import {
  analyzeJwt,
  CLAIM_DESCRIPTIONS,
  decodeJwt,
  HEADER_DESCRIPTIONS,
  isSymmetric,
  isTimeClaim,
  relativeTime,
  SAMPLE_SECRET,
  SAMPLE_TOKEN,
  supportsVerification,
  verifySignature,
  type Severity,
} from '../_lib/jwt';

const SEVERITY_ICON: Record<Severity, { icon: typeof Info; color: string }> = {
  ok: { icon: CheckCircle2, color: 'text-green-500' },
  info: { icon: Info, color: 'text-blue-500' },
  warning: { icon: AlertTriangle, color: 'text-orange-500' },
  danger: { icon: XCircle, color: 'text-destructive' },
};

function formatValue(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function ClaimsTable({
  data,
  descriptions,
  now,
}: {
  data: Record<string, unknown>;
  descriptions: Record<string, string>;
  now: number;
}) {
  return (
    <div className="divide-y rounded-lg border">
      {Object.entries(data).map(([key, value]) => (
        <div key={key} className="grid gap-1 px-3 py-2 sm:grid-cols-[minmax(120px,200px)_1fr]">
          <div>
            <span className="font-mono text-xs font-semibold">{key}</span>
            {descriptions[key] && <p className="text-muted-foreground text-xs">{descriptions[key]}</p>}
          </div>
          <div className="font-mono text-xs break-all">
            {formatValue(value)}
            {isTimeClaim(key, value) && (
              <span className="text-muted-foreground block font-sans">
                {new Date(value * 1000).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'medium' })} ·{' '}
                {relativeTime(value, now)}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function JwtDecoder() {
  const [token, setToken] = useState('');
  const [key, setKey] = useState('');
  const [keyIsBase64, setKeyIsBase64] = useState(false);
  const [verification, setVerification] = useState<{ valid: boolean } | { error: string } | null>(null);
  const [verifying, setVerifying] = useState(false);

  const { decoded, error } = useMemo(() => {
    if (!token.trim()) return { decoded: null, error: null };
    try {
      return { decoded: decodeJwt(token), error: null };
    } catch (err) {
      return { decoded: null, error: err instanceof Error ? err.message : 'Token inválido' };
    }
  }, [token]);

  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const findings = useMemo(() => (decoded ? analyzeJwt(decoded, now) : []), [decoded, now]);
  const alg = decoded ? String(decoded.header.alg ?? '') : '';

  const verify = async () => {
    if (!decoded) return;
    setVerifying(true);
    setVerification(null);
    try {
      setVerification({ valid: await verifySignature(decoded, key, keyIsBase64) });
    } catch (err) {
      setVerification({ error: err instanceof Error ? err.message : 'No se pudo verificar la firma.' });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="w-full max-w-5xl space-y-6">
      <div className="bg-card space-y-5 rounded-lg border p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading level={3}>Decodificador JWT</Heading>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setToken(SAMPLE_TOKEN);
                setKey(SAMPLE_SECRET);
                setKeyIsBase64(false);
                setVerification(null);
              }}
            >
              Ver un ejemplo
            </Button>
            {token && (
              <Button
                variant="outline"
                onClick={() => {
                  setToken('');
                  setKey('');
                  setVerification(null);
                }}
              >
                Limpiar
              </Button>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="jwt-input">Token JWT</Label>
          <Textarea
            id="jwt-input"
            value={token}
            onChange={(e) => {
              setToken(e.target.value);
              setVerification(null);
            }}
            placeholder="eyJhbGciOi..."
            className="min-h-[120px] font-mono text-xs break-all"
            spellCheck={false}
            data-test="jwt-input"
          />
          <p className="text-muted-foreground text-xs">
            Se decodifica en tu navegador mientras escribes; el token no se envía a ningún servidor. Aun así, evita pegar tokens de
            producción vigentes: dan acceso a la cuenta mientras no expiren.
          </p>
        </div>
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>

      {decoded && (
        <div className="space-y-6" data-test="results">
          <div className="bg-card rounded-lg border p-4 font-mono text-xs break-all">
            <span className="text-red-500">{decoded.parts[0]}</span>.<span className="text-purple-500">{decoded.parts[1]}</span>.
            <span className="text-blue-500">{decoded.parts[2]}</span>
          </div>

          <div className="bg-card space-y-3 rounded-lg border p-6">
            <Heading level={4}>Revisión de seguridad</Heading>
            <ul className="space-y-3">
              {findings.map((f) => {
                const style = SEVERITY_ICON[f.severity];
                return (
                  <li key={f.title} className="flex gap-3">
                    <style.icon className={cn('mt-0.5 h-4 w-4 shrink-0', style.color)} />
                    <div>
                      <p className="text-sm font-medium">{f.title}</p>
                      <p className="text-muted-foreground text-sm">{f.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="bg-card space-y-3 rounded-lg border p-6">
              <div className="flex items-center justify-between">
                <Heading level={4}>Encabezado</Heading>
                <Badge variant="outline">{alg || 'sin alg'}</Badge>
              </div>
              <ClaimsTable data={decoded.header} descriptions={HEADER_DESCRIPTIONS} now={now} />
            </div>
            <div className="bg-card space-y-3 rounded-lg border p-6">
              <Heading level={4}>Contenido (payload)</Heading>
              {decoded.payload ? (
                <ClaimsTable data={decoded.payload} descriptions={CLAIM_DESCRIPTIONS} now={now} />
              ) : (
                <pre className="bg-muted overflow-x-auto rounded-md p-3 text-xs">{decoded.rawPayload}</pre>
              )}
            </div>
          </div>

          <div className="bg-card space-y-4 rounded-lg border p-6">
            <Heading level={4}>Verificar la firma</Heading>
            {supportsVerification(alg) ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="key-input">
                    {isSymmetric(alg) ? 'Secreto compartido' : 'Clave pública (PEM "BEGIN PUBLIC KEY" o JWK en JSON)'}
                  </Label>
                  <Textarea
                    id="key-input"
                    value={key}
                    onChange={(e) => {
                      setKey(e.target.value);
                      setVerification(null);
                    }}
                    className="min-h-[80px] font-mono text-xs"
                    spellCheck={false}
                    placeholder={isSymmetric(alg) ? 'mi-secreto' : '-----BEGIN PUBLIC KEY-----\n...'}
                  />
                  {isSymmetric(alg) && (
                    <div className="flex items-center gap-2">
                      <Checkbox id="b64" checked={keyIsBase64} onCheckedChange={(v) => setKeyIsBase64(v === true)} />
                      <Label htmlFor="b64" className="text-sm">
                        El secreto está en Base64/Base64URL
                      </Label>
                    </div>
                  )}
                </div>
                <Button onClick={() => void verify()} disabled={!key || verifying}>
                  {verifying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}
                  Verificar firma
                </Button>
                {verification && 'valid' in verification && (
                  <div
                    className={cn(
                      'flex items-center gap-2 rounded-md border p-3 text-sm font-medium',
                      verification.valid ? 'border-green-500 text-green-600' : 'border-destructive text-destructive',
                    )}
                  >
                    {verification.valid ? <ShieldCheck className="h-4 w-4" /> : <ShieldX className="h-4 w-4" />}
                    {verification.valid
                      ? 'Firma válida: el token no fue modificado y lo firmó quien tiene esta clave.'
                      : 'Firma inválida: la clave no corresponde o el token fue modificado.'}
                  </div>
                )}
                {verification && 'error' in verification && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{verification.error}</AlertDescription>
                  </Alert>
                )}
              </>
            ) : (
              <p className="text-muted-foreground text-sm">
                {alg && alg.toLowerCase() !== 'none'
                  ? `La verificación de ${alg} no está disponible en el navegador.`
                  : 'El token no tiene firma que verificar.'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
