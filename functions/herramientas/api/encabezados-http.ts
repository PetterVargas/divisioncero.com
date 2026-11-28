import { z } from 'zod';

import { json, type ApiHandler } from '../../../lib/herramientas/api/http';
import { verifyCaptcha } from '../../../lib/herramientas/api/turnstile';

import {
  validateTargetUrl,
  type HeadersResponse,
  type RedirectHop,
} from '../../../app/herramientas/encabezados-seguridad-http/_lib/security-headers';

const BodySchema = z.object({ url: z.string().max(2048) });

const MAX_REDIRECTS = 6;
const TIMEOUT_MS = 10000;

const REQUEST_HEADERS = {
  'User-Agent': 'DivisionCero-Herramientas/1.0 (revision de encabezados de seguridad; +https://divisioncero.com/herramientas)',
  Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
};

/**
 * Obtiene los encabezados HTTP de un sitio siguiendo las redirecciones una a
 * una (cada destino se vuelve a validar) y sin leer el cuerpo de la respuesta.
 */
export const onRequestPost: ApiHandler = async ({ request, env }) => {
  try {
    const parsed = BodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return json({ success: false, error: 'Solicitud inválida' }, { status: 400 });

    const first = validateTargetUrl(parsed.data.url);
    if ('error' in first) return json({ success: false, error: first.error }, { status: 400 });

    const captchaError = await verifyCaptcha(request, env.CAPTCHA_SECRET_TOKEN);
    if (captchaError) return json({ success: false, error: captchaError }, { status: 403 });

    const redirects: RedirectHop[] = [];
    let current = first.url;

    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      let response: Response;
      try {
        response = await fetch(current.href, {
          method: 'GET',
          headers: REQUEST_HEADERS,
          redirect: 'manual',
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      } catch (error) {
        const timedOut = error instanceof Error && error.name === 'TimeoutError';
        return json(
          {
            success: false,
            error: timedOut ? 'El sitio tardó demasiado en responder.' : `No se pudo conectar con ${current.hostname}.`,
          },
          { status: 502 },
        );
      }
      // Solo interesan los encabezados: se descarta el cuerpo sin descargarlo.
      await response.body?.cancel();

      const location = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && location) {
        redirects.push({ url: current.href, status: response.status, location });
        if (i === MAX_REDIRECTS) {
          return json({ success: false, error: 'Demasiadas redirecciones.' }, { status: 502 });
        }
        const next = validateTargetUrl(new URL(location, current).href);
        if ('error' in next) {
          return json({ success: false, error: `La redirección lleva a un destino no permitido: ${next.error}` }, { status: 400 });
        }
        current = next.url;
        continue;
      }

      const data: HeadersResponse = {
        requestedUrl: first.url.href,
        finalUrl: current.href,
        status: response.status,
        redirects,
        headers: [...response.headers.entries()].filter(([name]) => name.toLowerCase() !== 'set-cookie'),
        setCookies: response.headers.getSetCookie?.() ?? [],
        fetchedAt: new Date().toISOString(),
      };
      return json({ success: true, data });
    }

    return json({ success: false, error: 'Demasiadas redirecciones.' }, { status: 502 });
  } catch (error) {
    console.error('Error al revisar encabezados HTTP:', error);
    return json({ success: false, error: 'Error interno al revisar el sitio.' }, { status: 500 });
  }
};
