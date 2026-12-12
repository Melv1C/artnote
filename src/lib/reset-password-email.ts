import '@tanstack/react-start/server-only';
import { Resend } from 'resend';
import { env } from './env';

const FROM = 'ArtNote <noreply@artnote.melvyn.be>';
const SUBJECT = 'Réinitialisez votre mot de passe ArtNote';

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

/** Send the reset link through Resend; without `RESEND_API_KEY`, log it instead. */
export async function sendResetPasswordEmail(to: string, url: string) {
  if (!resend) {
    console.info(`Password reset link for ${to}: ${url}`);
    return;
  }
  const { error } = await resend.emails.send({
    from: FROM,
    to,
    subject: SUBJECT,
    text: `Bonjour,

Vous avez demandé à réinitialiser votre mot de passe ArtNote. Ouvrez ce lien pour en choisir un nouveau :

${url}

Le lien est valable une heure. Si vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.`,
    html: `<p>Bonjour,</p>
<p>Vous avez demandé à réinitialiser votre mot de passe ArtNote.</p>
<p><a href="${url}">Choisir un nouveau mot de passe</a></p>
<p>Le lien est valable une heure. Si vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.</p>`,
  });
  if (error) throw new Error(`Resend refused the reset email: ${error.message}`);
}
