'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, X } from 'lucide-react';

import { TurnstileWidget, type TurnstileHandle } from '@/components/herramientas/turnstile-widget';
import { CAPTCHA_HEADER } from '@/lib/herramientas/turnstile';

// Tiempo que se deja ver el mensaje de agradecimiento antes de cerrar.
const CLOSE_AFTER_SUBMIT_MS = 5000;

type Status = 'idle' | 'sending' | 'done';

/**
 * Botón del banner superior que abre el formulario de suscripción en un popup.
 * El correo se envía a la Pages Function `/newsletter/api/suscribir` con el
 * token de Turnstile; el widget (y su script) solo se carga con el popup abierto.
 */
export function SubscribeDialog({ children }: { children: React.ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const captchaRef = useRef<TurnstileHandle>(null);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== 'done') return;
    const timer = setTimeout(() => dialogRef.current?.close(), CLOSE_AFTER_SUBMIT_MS);
    return () => clearTimeout(timer);
  }, [status]);

  function show() {
    setOpen(true);
    dialogRef.current?.showModal();
  }

  function onClose() {
    setOpen(false);
    setCaptchaToken(null);
    setError(null);
    if (status === 'done') {
      setStatus('idle');
      setEmail('');
      setAccepted(false);
    }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!accepted) {
      setError('Debes aceptar los Términos de servicio y la Política de privacidad.');
      return;
    }
    if (!captchaToken) {
      setError('Completa la verificación anti-bots antes de suscribirte.');
      return;
    }
    setStatus('sending');
    try {
      const response = await fetch('/newsletter/api/suscribir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', [CAPTCHA_HEADER]: captchaToken },
        body: JSON.stringify({ email, page: window.location.pathname, acceptedTerms: accepted }),
      });
      const result = await response.json().catch(() => null);
      if (!result?.success) throw new Error(result?.error ?? `HTTP ${response.status}`);
      setStatus('done');
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : 'No pudimos registrar tu suscripción.');
      // Cada token de Turnstile sirve una sola vez.
      captchaRef.current?.reset();
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="font-medium underline hover:text-white/80 transition-colors cursor-pointer"
      >
        {children}
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Suscríbete a DivisionCero"
        onClose={onClose}
        // Cierra al hacer clic en el fondo (fuera del contenido).
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-xl text-center border border-fd-border bg-fd-background p-0 text-fd-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        <div className="relative p-6 pt-12">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Cerrar"
            className="absolute right-3 top-3 rounded-md p-1.5 text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground transition-colors"
          >
            <X className="size-5" />
          </button>

          {status === 'done' ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
              <CheckCircle2 className="size-12 text-green-600" />
              <h2 className="text-xl font-semibold">¡Gracias por suscribirte!</h2>
              <p className="text-fd-muted-foreground">Te escribiremos a {email} con las novedades de DivisionCero.</p>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={submit}>
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold">🚀 Newsletter de DivisionCero</h2>
                <p className="text-fd-muted-foreground">
                  Recibe en tu correo las novedades de ciberseguridad, herramientas y publicaciones de DivisionCero.
                </p>
              </div>
              <div className="space-y-2">
                <label htmlFor="newsletter-email" className="block text-sm font-medium">
                  Correo electrónico
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-fd-border bg-fd-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
                />
              </div>
              <label className="flex items-start justify-center gap-2 text-left text-sm text-fd-muted-foreground">
                <input
                  type="checkbox"
                  required
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-fd-primary"
                />
                <span>
                  Acepto los{' '}
                  <a href="/legal/terminos-de-servicio" target="_blank" className="font-medium text-fd-foreground underline">
                    Términos de servicio
                  </a>{' '}
                  y la{' '}
                  <a href="/legal/politica-de-privacidad" target="_blank" className="font-medium text-fd-foreground underline">
                    Política de privacidad
                  </a>
                  .
                </span>
              </label>
              {open && <TurnstileWidget ref={captchaRef} onToken={setCaptchaToken} />}
              {error && (
                <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={status === 'sending' || !email.trim() || !accepted || !captchaToken}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground transition-colors hover:bg-fd-primary/80 disabled:pointer-events-none disabled:opacity-50"
              >
                {status === 'sending' && <Loader2 className="size-4 animate-spin" />}
                Suscribirme
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
