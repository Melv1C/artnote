import { NotFound } from '@/components/layout/not-found';
import { PageLoading } from '@/components/layout/page-loading';
import { RouteError } from '@/components/layout/route-error';
import { createRouter } from '@tanstack/react-router';
import { getGlobalStartContext } from '@tanstack/react-start';
import { routeTree } from './routeTree.gen';

export function getRouter() {
  const router = createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    // A page opens on fresh data, not its cached copy: forms read their record once, on mount
    defaultStaleReloadMode: 'blocking',
    defaultPendingComponent: PageLoading,
    defaultNotFoundComponent: NotFound,
    defaultErrorComponent: RouteError,
    // The Content-Security-Policy nonce of the request (src/start.ts), for the inline scripts
    ssr: { nonce: getGlobalStartContext()?.nonce },
  });

  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
  interface StaticDataRouteOption {
    /** The page fills the phone screen: no footer below it on phones (`MainLayout`). */
    fillsPhoneScreen?: boolean;
    /** The route and the routes below it bring their own shell instead of the reader's `MainLayout`. */
    hasOwnLayout?: boolean;
    /** False: no Umami page view for the route and the routes below it, which are not reading. */
    measured?: boolean;
  }
}
