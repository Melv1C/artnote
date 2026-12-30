import '@tanstack/react-start/server-only';
import { Resend } from 'resend';

import { env } from './env/env';

const FROM = 'ArtNote <noreply@artnote.melvyn.be>';
const TIMEOUT_MS = 10_000;

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

/** A French email that leads to one link: a greeting, `intro`, the link labelled `action`, `outro`. */
interface LinkEmail {
  to: string;
  subject: string;
  intro: string;
  action: string;
  url: string;
  outro: string;
}

async function sendLinkEmail(
  { to, subject, intro, action, url, outro }: LinkEmail,
  timeoutMs: number,
) {
  if (!resend) {
    console.info(`« ${subject} » for ${to}: ${url}`);

    return;
  }

  const { error } = await resend.emails.send(
    {
      from: FROM,
      to,
      subject,
      text: `Bonjour,

${intro}

${action} :
${url}

${outro}`,
      html: `<p>Bonjour,</p>
<p>${intro}</p>
<p><a href="${url.replaceAll('&', '&amp;')}">${action}</a></p>
<p>${outro}</p>`,
    },
    { signal: AbortSignal.timeout(timeoutMs) },
  );

  if (error) {
    throw new Error(`Resend refused « ${subject} »: ${error.message}`);
  }
}

/** Send the email through Resend, or log its link without `RESEND_API_KEY`. Log a failure, never throw it. */
export async function trySendLinkEmail(email: LinkEmail, timeoutMs = TIMEOUT_MS) {
  try {
    await sendLinkEmail(email, timeoutMs);
  } catch (error) {
    console.error(error);
  }
}
