import { useMatch } from '@tanstack/react-router';
import { BookOpenText, Home, Info, Library, Map as MapIcon, type LucideIcon } from 'lucide-react';

interface SiteNavItem {
  label: string;
  to: '/' | '/artworks' | '/expositions' | '/carte' | '/about';
  icon: LucideIcon;
  exact?: boolean;
  tabBarOnly?: boolean;
}

const SITE_NAV: SiteNavItem[] = [
  { label: 'Accueil', to: '/', icon: Home, exact: true, tabBarOnly: true },
  { label: 'Notices', to: '/artworks', icon: BookOpenText },
  { label: 'Expositions', to: '/expositions', icon: Library },
  { label: 'Carte', to: '/carte', icon: MapIcon },
  { label: 'À propos', to: '/about', icon: Info },
];

/**
 * The reader's sections: the top bar on wide screens, the tab bar on phones, the footer.
 * « Expositions » is one only once an exhibition is published.
 */
export function useSiteNav() {
  const hasExhibitions = useMatch({
    from: '__root__',
    select: match => match.loaderData?.hasExhibitions === true,
  });

  return SITE_NAV.filter(item => item.to !== '/expositions' || hasExhibitions);
}
