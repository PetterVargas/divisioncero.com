/**
 * Recibe (solo por Service Binding desde la Pages Function del newsletter) los datos de una
 * suscripción ya validada y manda el aviso al correo verificado de DivisionCero.
 *
 * Tipos mínimos escritos a mano para no sumar @cloudflare/workers-types al proyecto.
 */

interface SendEmail {
  send(message: {
    to: string | string[];
    from: string | { email: string; name?: string };
    subject: string;
    html?: string;
    text?: string;
    replyTo?: string;
  }): Promise<{ messageId: string }>;
}

interface Env {
  EMAIL: SendEmail;
  NEWSLETTER_FROM: string;
  NEWSLETTER_TO?: string;
}

export interface Subscription {
  email: string;
  page?: string;
  /** Momento en que aceptó los Términos de servicio y la Política de privacidad. */
  acceptedTermsAt?: string;
  country?: string;
  userAgent?: string;
}

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);

function reply(status: number, body: { success: boolean; error?: string; messageId?: string }) {
  return Response.json(body, { status });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') return reply(405, { success: false, error: 'Método no permitido' });
    if (!env.NEWSLETTER_TO) {
      console.error('NEWSLETTER_TO no está configurado');
      return reply(500, { success: false, error: 'Destino no configurado' });
    }

    const sub = (await request.json().catch(() => null)) as Subscription | null;
    if (!sub || typeof sub.email !== 'string') return reply(400, { success: false, error: 'Solicitud inválida' });

    const date = new Date().toISOString();
    const rows: [string, string | undefined][] = [
      ['Correo', sub.email],
      ['Fecha (UTC)', date],
      ['Página', sub.page],
      ['Aceptó términos y privacidad (UTC)', sub.acceptedTermsAt],
      ['País', sub.country],
      ['Navegador', sub.userAgent],
    ];
    const present = rows.filter((row): row is [string, string] => Boolean(row[1]));

    try {
      const { messageId } = await env.EMAIL.send({
        to: env.NEWSLETTER_TO,
        from: { email: env.NEWSLETTER_FROM, name: 'Newsletter DivisionCero' },
        // Responder al aviso le escribe directamente al nuevo suscriptor.
        replyTo: sub.email,
        subject: `Nueva suscripción al newsletter: ${sub.email}`,
        text: ['Nueva suscripción al newsletter de DivisionCero.', '', ...present.map(([k, v]) => `${k}: ${v}`)].join('\n'),
        html: `<h2>Nueva suscripción al newsletter</h2><table cellpadding="4">${present
          .map(([k, v]) => `<tr><th align="left">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`)
          .join('')}</table>`,
      });
      console.log('Aviso de suscripción enviado', messageId);
      return reply(200, { success: true, messageId });
    } catch (error) {
      const code = (error as { code?: string }).code;
      console.error('Email Sending falló', code, (error as Error).message);
      return reply(502, { success: false, error: code ?? 'E_UNKNOWN' });
    }
  },
};
