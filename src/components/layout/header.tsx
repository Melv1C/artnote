import { Logo } from '@/components/brand/logo';
import { ModeToggle } from '@/components/theme/theme-toggle';
import { AuthButton } from '@/features/auth/components/auth-button';
import { AuthDialog } from '@/features/auth/components/auth-dialog';
import { NotificationsBell } from '@/features/notifications/components/notifications';
import { NewNoticesDot } from '@/features/new-notices/components/new-notices';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { SITE_NAV } from './site-navigation';

export function Header() {
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);

  return (
    <>
      <header className="pt-safe sticky top-0 z-40 w-full border-b border-border/60 bg-background">
        <div className="page-width flex h-(--header-height) items-center justify-between gap-4">
          <Logo />

          {/* Wide screens: sections in the bar. Phones use the tab bar at the bottom. */}
          <nav aria-label="Navigation principale" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {SITE_NAV.filter(item => !item.tabBarOnly).map(item => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    activeOptions={{ exact: item.exact }}
                    className="relative rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[status=active]:bg-accent data-[status=active]:text-accent-foreground"
                  >
                    {item.label}
                    {item.to === '/artworks' && <NewNoticesDot className="top-1 right-1" />}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1.5">
            <NotificationsBell />
            <ModeToggle />
            <AuthButton onSignInClick={() => setIsAuthDialogOpen(true)} />
          </div>
        </div>
      </header>
      <AuthDialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen} />
    </>
  );
}
