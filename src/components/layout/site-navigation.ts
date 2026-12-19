import { BookOpenText, Home, Info, Library, Map as MapIcon, type LucideIcon } from 'lucide-react';

export interface SiteNavItem {
  label: string;
  to: '/' | '/artworks' | '/expositions' | '/carte' | '/about';
  icon: LucideIcon;
  /** Active only on this exact path, not on the paths below it */
  exact?: boolean;
  /** Only in the phone's tab bar: the header and the footer reach it through the logo */
  tabBarOnly?: boolean;
}

/** The reader's sections: the top bar on wide screens, the tab bar on phones, the footer. */
export const SITE_NAV: SiteNavItem[] = [
  { label: 'Accueil', to: '/', icon: Home, exact: true, tabBarOnly: true },
  { label: 'Notices', to: '/artworks', icon: BookOpenText },
  { label: 'Expositions', to: '/expositions', icon: Library },
  { label: 'Carte', to: '/carte', icon: MapIcon },
  { label: 'À propos', to: '/about', icon: Info },
];
