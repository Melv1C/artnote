import '@tanstack/react-start/server-only';
import { UserRoleSchema } from '@/schemas/enums';
import { IMPERSONATION_SECONDS, SUSPENSION_SECONDS } from '@/schemas/user/admin-inputs';
import { MIN_PASSWORD_LENGTH } from '@/schemas/user/password-reset';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { admin } from 'better-auth/plugins';
import { tanstackStartCookies } from 'better-auth/tanstack-start';
import { env } from '../env/env';
import { ac, roles } from './permissions';
import { prisma } from '../db/prisma';
import { sendLinkEmail } from '../email';

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
    // A failed user delete must roll back the sessions and accounts it removed first
    transaction: true,
  }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BASE_URL,
  // Rate limiting keys on the client IP: read it from the header the reverse proxy sets
  ...(env.CLIENT_IP_HEADER && {
    advanced: { ipAddress: { ipAddressHeaders: [env.CLIENT_IP_HEADER] } },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
    // The link stays valid for an hour, Better Auth's default. Not awaited: a slower answer for an
    // existing account would tell who has one
    sendResetPassword: async ({ user, url }) => {
      void sendLinkEmail({
        to: user.email,
        subject: 'Réinitialisez votre mot de passe ArtNote',
        intro: 'Vous avez demandé à réinitialiser votre mot de passe ArtNote.',
        action: 'Choisir un nouveau mot de passe',
        url,
        outro:
          'Le lien est valable une heure. Si vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.',
      }).catch(console.error);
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
    // A refused sign-in from an unconfirmed account is the only way to get a new link
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    // The link stays valid for an hour, Better Auth's default. It opens the home page, which shows
    // a toast for `confirmation`, or for the `error` Better Auth adds when the link is refused
    sendVerificationEmail: async ({ user, url }) => {
      const link = new URL(url);
      link.searchParams.set('callbackURL', '/?confirmation=email');
      void sendLinkEmail({
        to: user.email,
        subject: 'Confirmez votre adresse e-mail ArtNote',
        intro: 'Confirmez votre adresse e-mail pour activer votre compte ArtNote.',
        action: 'Confirmer mon adresse e-mail',
        url: link.href,
        outro:
          'Le lien est valable une heure. Si vous n’avez pas créé de compte ArtNote, ignorez cet e-mail.',
      }).catch(console.error);
    },
  },
  user: {
    additionalFields: {
      // Set only through `updateProfile`, which validates them; not through Better Auth's endpoints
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
    // Must stay last so auth cookies are set through TanStack Start's cookie helpers
    tanstackStartCookies(),
  ],
});
