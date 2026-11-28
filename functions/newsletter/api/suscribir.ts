import { z } from 'zod';

import { json } from '../../../lib/herramientas/api/http';
import { verifyCaptcha } from '../../../lib/herramientas/api/turnstile';

import type { Subscription } from '../../../workers/newsletter-mailer/src/index';

interface Env {
  CAPTCHA_SECRET_TOKEN?: string;
  /** Service Binding al Worker `divisioncero-newsletter-mailer`, que tiene el binding `send_email`. */
  NEWSLETTER_MAILER?: { fetch: (input: string, init?: RequestInit) => Promise<Response> };
}

const BodySchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  page: z.string().max(512).optional(),
  acceptedTerms: z.literal(true, 'Debes aceptar los Términos de servicio y la Política de privacidad'),
});

/**
 * Suscripción al newsletter: valida el correo y el captcha y le pide al Worker del newsletter que
 * envíe el aviso por Email Sending.
 */
export async function onRequestPost({ request, env }: { request: Request; env: Env }): Promise<Response> {
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const termsIssue = parsed.error.issues.find((issue) => issue.path[0] === 'acceptedTerms');
    return json({ success: false, error: termsIssue?.message ?? 'Ingresa un correo válido' }, { status: 400 });
  }

  const captchaError = await verifyCaptcha(request, env.CAPTCHA_SECRET_TOKEN);
  if (captchaError) return json({ success: false, error: captchaError }, { status: 403 });

  if (!env.NEWSLETTER_MAILER) {
    console.error('Falta el Service Binding NEWSLETTER_MAILER');
    return json({ success: false, error: 'La suscripción no está disponible. Intenta más tarde' }, { status: 503 });
  }

  const subscription: Subscription = {
    email: parsed.data.email,
    page: parsed.data.page,
    acceptedTermsAt: new Date().toISOString(),
    country: request.headers.get('cf-ipcountry') ?? undefined,
    userAgent: request.headers.get('user-agent')?.slice(0, 300) ?? undefined,
  };

  try {
    // El host es irrelevante en un Service Binding; solo se usa para formar la URL.
    const response = await env.NEWSLETTER_MAILER.fetch('https://newsletter-mailer/suscripcion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subscription),
    });
    if (response.ok) return json({ success: true });
    console.error('El Worker del newsletter respondió', response.status, await response.text());
  } catch (error) {
    console.error('No se pudo contactar al Worker del newsletter', error);
  }
  return json({ success: false, error: 'No pudimos registrar tu suscripción. Intenta más tarde' }, { status: 502 });
}
