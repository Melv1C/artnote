import { z } from '@/lib/zod';

import { DEFAULT_BASE_URL } from './base-url';

const DEV_AUTH_SECRET = 'dev-only-better-auth-secret';

const STORAGE_KEYS = [
  'S3_ENDPOINT',
  'S3_BUCKET',
  'S3_ACCESS_KEY_ID',
  'S3_SECRET_ACCESS_KEY',
  'S3_PUBLIC_URL',
] as const;

const VAPID_KEYS = ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT'] as const;

const envSchema = z
  .object({
    NODE_ENV: z.string().optional(),
    BASE_URL: z.url().optional(),
    DOKPLOY_DEPLOY_URL: z.string().optional(),
    PRISMA_DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(10).optional(),
    CRON_SECRET: z.string().min(16).optional(),
    // WARNING: name only a header the reverse proxy overwrites: a client can send any header
    CLIENT_IP_HEADER: z
      .string()
      .regex(/^[A-Za-z0-9-]+$/u)
      .transform(name => name.toLowerCase())
      .optional(),
    S3_ENDPOINT: z.url().optional(),
    S3_BUCKET: z.string().min(3).optional(),
    S3_ACCESS_KEY_ID: z.string().min(3).optional(),
    S3_SECRET_ACCESS_KEY: z.string().min(8).optional(),
    S3_PUBLIC_URL: z.url().optional(),
    UMAMI_WEBSITE_ID: z.uuid().optional(),
    ALLOW_INDEXING: z.stringbool().default(false),
    VAPID_PUBLIC_KEY: z.string().min(1).optional(),
    VAPID_PRIVATE_KEY: z.string().min(1).optional(),
    VAPID_SUBJECT: z
      .string()
      .regex(/^(?:mailto|https):/u)
      .optional(),
    RESEND_API_KEY: z.string().min(1).optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && !env.BETTER_AUTH_SECRET) {
      ctx.addIssue({
        code: 'custom',
        path: ['BETTER_AUTH_SECRET'],
        message: 'required when NODE_ENV=production',
      });
    }

    const storageKeys = STORAGE_KEYS.filter(key => env[key] !== undefined);

    if (storageKeys.length > 0 && storageKeys.length < STORAGE_KEYS.length) {
      for (const key of STORAGE_KEYS.filter(name => env[name] === undefined)) {
        ctx.addIssue({ code: 'custom', path: [key], message: 'set all S3_* variables, or none' });
      }
    }

    const vapidKeys = VAPID_KEYS.filter(key => env[key] !== undefined);

    if (vapidKeys.length > 0 && vapidKeys.length < VAPID_KEYS.length) {
      for (const key of VAPID_KEYS.filter(name => env[name] === undefined)) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: 'set all VAPID_* variables, or none',
        });
      }
    }
  })
  .transform(
    ({
      DOKPLOY_DEPLOY_URL,
      S3_ENDPOINT,
      S3_BUCKET,
      S3_ACCESS_KEY_ID,
      S3_SECRET_ACCESS_KEY,
      S3_PUBLIC_URL,
      VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY,
      VAPID_SUBJECT,
      ...env
    }) => ({
      ...env,
      BASE_URL: DOKPLOY_DEPLOY_URL
        ? withProtocol(DOKPLOY_DEPLOY_URL)
        : (env.BASE_URL ?? DEFAULT_BASE_URL),
      BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET ?? DEV_AUTH_SECRET,
      storage:
        S3_ENDPOINT && S3_BUCKET && S3_ACCESS_KEY_ID && S3_SECRET_ACCESS_KEY && S3_PUBLIC_URL
          ? {
              endpoint: S3_ENDPOINT,
              bucket: S3_BUCKET,
              accessKeyId: S3_ACCESS_KEY_ID,
              secretAccessKey: S3_SECRET_ACCESS_KEY,
              publicUrl: S3_PUBLIC_URL.replace(/\/+$/u, ''),
            }
          : null,
      push:
        VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY && VAPID_SUBJECT && !DOKPLOY_DEPLOY_URL
          ? { publicKey: VAPID_PUBLIC_KEY, privateKey: VAPID_PRIVATE_KEY, subject: VAPID_SUBJECT }
          : null,
    }),
  );

function withProtocol(url: string) {
  return /^https?:\/\//u.test(url) ? url : `https://${url}`;
}

/**
 * Parse environment variables, throwing one error that lists every invalid variable.
 */
export function parseEnv(source: Record<string, string | undefined>) {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`);

    throw new Error(`Invalid environment variables:\n${issues.join('\n')}`);
  }

  return result.data;
}
