'use client';

import { useRef, useState } from 'react';

import { AlertTriangle, Eye, EyeOff, Loader2, ShieldCheck, ShieldX } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/herramientas/ui/alert';
import { Button } from '@/components/herramientas/ui/button';
import { Heading } from '@/components/herramientas/ui/heading';
import { Input } from '@/components/herramientas/ui/input';
import { Label } from '@/components/herramientas/ui/label';
import { cn } from '@/lib/herramientas/utils';

import { checkPassword, formatCount, type PwnedResult } from '../_lib/pwned';

export function PwnedPasswordChecker() {
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [result, setResult] = useState<PwnedResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const run = async () => {
    if (!password) {
      setError('Escribe una contraseña para verificar.');
      return;
    }
    setError(null);
    setResult(null);
    setLoading(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      setResult(await checkPassword(password, controller.signal));
    } catch (err) {
      setError(
        controller.signal.aborted
          ? 'El servicio tardó demasiado en responder. Intenta de nuevo.'
          : `No se pudo consultar el servicio: ${err instanceof Error ? err.message : 'error desconocido'}.`,
      );
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  const found = result !== null && result.count > 0;

  return (
    <div className="w-full max-w-2xl space-y-6">
      <form
        className="bg-card space-y-5 rounded-lg border p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <Heading level={3}>¿Mi contraseña está filtrada?</Heading>
        <div className="space-y-2">
          <Label htmlFor="password-input">Contraseña</Label>
          <div className="flex gap-2">
            <Input
              id="password-input"
              type={visible ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setResult(null);
              }}
              autoComplete="off"
              spellCheck={false}
              className="font-mono"
              data-test="password-input"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-muted-foreground text-xs">
            Tu contraseña nunca sale del navegador: se calcula su hash SHA-1 y solo se envían los 5 primeros caracteres a Pwned
            Passwords (Have I Been Pwned), que responde con cientos de hashes parecidos. La comparación final se hace aquí.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={loading || !password} data-test="check-button">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
            Verificar
          </Button>
          {(password || result) && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPassword('');
                setResult(null);
                setError(null);
              }}
            >
              Borrar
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
        <div
          className={cn(
            'space-y-3 rounded-lg border p-6',
            found ? 'border-destructive bg-destructive/5' : 'border-green-500 bg-green-500/5',
          )}
          data-test="result"
        >
          <div className="flex items-center gap-3">
            {found ? (
              <ShieldX className="text-destructive h-8 w-8 shrink-0" />
            ) : (
              <ShieldCheck className="h-8 w-8 shrink-0 text-green-500" />
            )}
            <p className="text-lg font-semibold">
              {found
                ? `Esta contraseña apareció ${formatCount(result.count)} ${result.count === 1 ? 'vez' : 'veces'} en filtraciones`
                : 'No aparece en las filtraciones conocidas'}
            </p>
          </div>
          {found ? (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              <li>No la uses: los atacantes la prueban primero en ataques de diccionario y de relleno de credenciales.</li>
              <li>Si la usas en alguna cuenta, cámbiala ya y no la repitas en otros servicios.</li>
              <li>Activa la verificación en dos pasos (2FA) donde puedas.</li>
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">
              Eso no la hace segura: puede ser corta o predecible. Revisa su fortaleza con el{' '}
              <a href="/herramientas/analizador-contrasenas" className="text-primary underline underline-offset-2">
                analizador de contraseñas
              </a>
              .
            </p>
          )}
          <p className="text-muted-foreground text-xs">
            Prefijo enviado: <span className="font-mono">{result.prefix}</span> · el rango tenía {formatCount(result.rangeSize)}{' '}
            hashes. ¿Necesitas una nueva? Usa el{' '}
            <a href="/herramientas/generador-contrasenas" className="text-primary underline underline-offset-2">
              generador de contraseñas
            </a>
            .
          </p>
        </div>
      )}
    </div>
  );
}
