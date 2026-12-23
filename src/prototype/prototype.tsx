/** PROTOTYPE, throwaway: picks the variant's shell and pages. */
import { use, type ReactNode } from 'react';

import type { fetchFilteredArtworks } from '@/features/artworks/actions/artwork-queries';

import * as a from './a-cimaise';
import * as b from './b-visite';
import * as c from './c-frise';
import * as d from './d-edition';
import * as e from './e-plein-cadre';
import * as f from './f-promenade';
import * as g from './g-cartes';
import * as h from './h-loupe';
import * as i from './i-ephemeride';
import * as j from './j-audioguide';
import { describe } from './notices';
import type { NoticePageProps } from './shared';
import type { Redesign } from './variants';

const PAGES = { a, b, c, d, e, f, g, h, i, j };

export function PrototypeShell({ variant, children }: { variant: Redesign; children: ReactNode }) {
  const { Shell } = PAGES[variant];

  return <Shell>{children}</Shell>;
}

export function PrototypeHome({ variant }: { variant: Redesign }) {
  const { Home } = PAGES[variant];

  return <Home />;
}

export function PrototypeList({
  variant,
  results,
}: {
  variant: Redesign;
  results: ReturnType<typeof fetchFilteredArtworks>;
}) {
  const { List } = PAGES[variant];

  return <List notices={use(results).artworks.map(describe)} />;
}

export function PrototypeNotice({ variant, ...props }: { variant: Redesign } & NoticePageProps) {
  const { NoticePage } = PAGES[variant];

  return <NoticePage key={props.artwork.id} {...props} />;
}
