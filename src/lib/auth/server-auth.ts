import '@tanstack/react-start/server-only';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { admin } from 'better-auth/plugins';
import { tanstackStartCookies } from 'better-auth/tanstack-start';

import { prisma } from '@/lib/db/prisma';
import { trySendLinkEmail } from '@/lib/email';
import { env } from '@/lib/env/env';
import { acceptsAccount, acceptsEmail } from '@/lib/request/limits';
import { TOO_MANY_REQUESTS } from '@/lib/request/rate-limiter';
import { UserRoleSchema } from '@/schemas/enums';
import { IMPERSONATION_SECONDS, SUSPENSION_SECONDS } from '@/schemas/user/admin-inputs';
import { MIN_PASSWORD_LENGTH } from '@/schemas/user/password-reset';
import { SignUpProfileSchema } from '@/schemas/user/sign-in';

import { ac, roles } from './permissions';

const checkSignUpProfile = createAuthMiddleware(async ctx => {
  if (ctx.path !== '/sign-up/email') {
    return;
  }

  const profile = await SignUpProfileSchema.safeParseAsync(ctx.body);

  if (!profile.success) {
    throw new APIError('BAD_REQUEST', { message: profile.error.issues[0]?.message });
  }

  if (!acceptsAccount()) {
    throw new APIError('TOO_MANY_REQUESTS', { message: TOO_MANY_REQUESTS });
  }

  return { context: { body: profile.data } };
});

// WARNING: tells the client nothing: a different answer for an existing account would tell who has one
function sendWithinLimit(email: Parameters<typeof trySendLinkEmail>[0]) {
  if (acceptsEmail()) {
    void trySendLinkEmail(email);
  } else {
    console.warn(`« ${email.subject} » not sent: its client caused too many emails`);
  }
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
    transaction: true,
  }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BASE_URL,
  ...(env.CLIENT_IP_HEADER && {
    advanced: { ipAddress: { ipAddressHeaders: [env.CLIENT_IP_HEADER] } },
  }),
  disabledPaths: ['/update-user'],
  hooks: { before: checkSignUpProfile },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
    // WARNING: not awaited: a slower answer for an existing account would tell who has one
    // oxlint-disable-next-line typescript/require-await
    sendResetPassword: async ({ user, url }) => {
      sendWithinLimit({
        to: user.email,
        subject: 'Réinitialisez votre mot de passe ArtNote',
        intro: 'Vous avez demandé à réinitialiser votre mot de passe ArtNote.',
        action: 'Choisir un nouveau mot de passe',
        url,
        outro:
          'Le lien est valable une heure. Si vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.',
      });
    },
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    signUp: {
      enabled: true,
      fields: {
        name: { type: 'text', required: true },
      },
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    // oxlint-disable-next-line typescript/require-await
    sendVerificationEmail: async ({ user, url }) => {
      const link = new URL(url);

      link.searchParams.set('callbackURL', '/?confirmation=email');

      sendWithinLimit({
        to: user.email,
        subject: 'Confirmez votre adresse e-mail ArtNote',
        intro: 'Confirmez votre adresse e-mail pour activer votre compte ArtNote.',
        action: 'Confirmer mon adresse e-mail',
        url: link.href,
        outro:
          'Le lien est valable une heure. Si vous n’avez pas créé de compte ArtNote, ignorez cet e-mail.',
      });
    },
  },
  user: {
    additionalFields: {
      bio: { type: 'string', required: false, input: false },
      cv: { type: 'string', required: false, input: false },
    },
  },
  plugins: [
    admin({
      ac,
      roles,
      adminRoles: [UserRoleSchema.enum.admin],
      defaultRole: UserRoleSchema.enum.user,
      defaultBanReason: "Violation des conditions d'utilisation",
      bannedUserMessage:
        "Votre compte a été suspendu. Veuillez contacter le support si vous pensez qu'il s'agit d'une erreur.",
      impersonationSessionDuration: IMPERSONATION_SECONDS,
      defaultBanExpiresIn: SUSPENSION_SECONDS,
    }),
    // WARNING: must stay last so auth cookies are set through TanStack Start cookie helpers
    tanstackStartCookies(),
  ],
});
