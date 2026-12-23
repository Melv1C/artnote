/// <reference types="vite/client" />
import {
  HeadContent,
  Scripts,
  createRootRoute,
  retainSearchParams,
  useMatches,
  useRouter,
} from '@tanstack/react-router';
import { ThemeProvider } from 'next-themes';
import { type PropsWithChildren, useEffect } from 'react';

import { ConfirmProvider } from '@/components/confirm-dialog';
import { MainLayout } from '@/components/layout/main-layout';
import { NotFound } from '@/components/layout/not-found';
import { THEME_COLORS } from '@/components/theme/colors';
import { ThemeColor } from '@/components/theme/theme-color';
import { Toaster } from '@/components/ui/sonner';
import { fetchLatestPublishedArtworks } from '@/features/artworks/actions/artwork-queries';
import { getUmamiWebsiteId } from '@/features/analytics/actions/umami-config';
import { useUmamiPageViews } from '@/features/analytics/hooks/use-umami-page-views';
import { getSiteUrl, ogImageMeta, pageMeta } from '@/lib/seo';
import { DEFAULT_OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from '@/lib/site';
import { cn } from '@/lib/utils';
import { PhoneStage, useOnStage } from '@/prototype/phone-stage';
import { PrototypeShell } from '@/prototype/prototype';
import { PrototypeSwitcher } from '@/prototype/prototype-switcher';
import { useRedesign, useVariant, VARIANTS, VariantSearchSchema } from '@/prototype/variants';

import appCss from '@/styles.css?url';

async function loadRoot() {
  const [siteUrl, umamiWebsiteId, prototypeNotices] = await Promise.all([
    getSiteUrl(),
    getUmamiWebsiteId(),
    fetchLatestPublishedArtworks({ data: 24 }),
  ]);

  return { siteUrl, umamiWebsiteId, prototypeNotices };
}

export const Route = createRootRoute({
  validateSearch: VariantSearchSchema,
  search: { middlewares: [retainSearchParams(['variant'])] },
  loader: loadRoot,
  staleTime: Infinity,
  head: ({
    loaderData: { siteUrl, umamiWebsiteId } = { siteUrl: '', umamiWebsiteId: null },
  }) => ({
    meta: [
      // oxlint-disable-next-line unicorn/text-encoding-identifier-case -- HTML requires "utf-8"
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { name: 'theme-color', media: '(prefers-color-scheme: light)', content: THEME_COLORS.light },
      { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: THEME_COLORS.dark },
      { name: 'color-scheme', content: 'light dark' },
      { name: 'application-name', content: SITE_NAME },
      { name: 'apple-mobile-web-app-title', content: SITE_NAME },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
      { name: 'format-detection', content: 'telephone=no' },
      ...pageMeta(SITE_TITLE, SITE_DESCRIPTION),
      { property: 'og:locale', content: 'fr_BE' },
      { property: 'og:site_name', content: SITE_NAME },
      { property: 'og:type', content: 'website' },
      ...ogImageMeta(siteUrl, [DEFAULT_OG_IMAGE]),
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/icon.png', type: 'image/png' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: 'ArtNote - Notices',
        href: '/feed.xml',
      },
    ],
    scripts: umamiWebsiteId
      ? [
          {
            src: '/stats/script.js',
            defer: true,
            'data-website-id': umamiWebsiteId,
            'data-host-url': '/stats',
            'data-auto-pageview': 'false',
            'data-exclude-search': 'true',
            'data-do-not-track': 'true',
          },
        ]
      : [],
  }),
  notFoundComponent: NotFound,
  shellComponent: RootDocument,
});

function RootDocument({ children }: PropsWithChildren) {
  useUmamiPageViews();

  useEffect(() => {
    document.documentElement.dataset.hydrated = '';
  }, []);

  const variant = useVariant();
  const redesign = useRedesign();
  const onStage = useOnStage();

  const nonce = useRouter().options.ssr?.nonce;

  const hasOwnLayout = useMatches({
    select: matches => matches.some(match => match.staticData.hasOwnLayout === true),
  });

  return (
    <html suppressHydrationWarning lang="fr" className="h-full" data-variant={variant}>
      <head>
        <HeadContent />
        {variant && VARIANTS[variant].fonts && (
          <link rel="stylesheet" href={VARIANTS[variant].fonts} />
        )}
      </head>
      <body className={cn('antialiased', 'min-h-full')}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          nonce={nonce}
        >
          <ConfirmProvider>
            {onStage && <PhoneStage />}
            {!onStage && hasOwnLayout && children}
            {!onStage && !hasOwnLayout && redesign && (
              <PrototypeShell variant={redesign}>{children}</PrototypeShell>
            )}
            {!onStage && !hasOwnLayout && !redesign && <MainLayout>{children}</MainLayout>}
          </ConfirmProvider>
          {!onStage && <PrototypeSwitcher />}
          <Toaster
            mobileOffset={{
              bottom: 'calc(var(--tabbar-height) + env(safe-area-inset-bottom) + 0.5rem)',
            }}
          />
          <ThemeColor />
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  );
}
