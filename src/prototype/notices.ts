/** PROTOTYPE, throwaway: what the variants derive from the published notices. */
import { getRouteApi, useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import { artistNames, mainImage } from '@/features/artworks/lib/artwork-display';
import { useDebounce } from '@/hooks/use-debounce';
import type { PublicArtwork } from '@/schemas/artwork/artwork';

const root = getRouteApi('__root__');

const number = (text: string) => Number(text.replace(',', '.'));

/** The long side in cm, from "68 x 40 cm"; null when the notice does not say. */
function longSide(dimensions: string | null) {
  const match = dimensions?.match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)/);

  return match ? Math.max(number(match[1]), number(match[2])) : null;
}

export function describe(artwork: PublicArtwork) {
  const image = mainImage(artwork.images)?.image;
  const ratio = image?.width && image.height ? image.width / image.height : 1.25;
  const known = longSide(artwork.dimensions);
  const side = known ?? 80;
  const text = (artwork.notice ?? '')
    .replace(/<ol class="footnotes[\s\S]*$/, '')
    .replaceAll(/<sup[\s\S]*?<\/sup>/g, '')
    .replaceAll(/<[^>]+>/g, ' ')
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll(/\s+/g, ' ')
    .replaceAll(/ ([.,])/g, '$1')
    .trim();

  return {
    artwork,
    id: artwork.id,
    title: artwork.title,
    artist: artistNames(artwork.artists) || 'Artiste inconnu',
    image,
    ratio,
    year: Number(artwork.creationYear?.match(/\d{4}/)?.[0] ?? 0),
    /** Real size in cm. The photo's proportions win over the notice's height and width order. */
    cm: ratio >= 1 ? { w: side, h: side / ratio } : { w: side * ratio, h: side },
    sizeKnown: known !== null,
    minutes: Math.max(1, Math.round(text.split(' ').length / 220)),
    text,
    lead: text.match(/^.{60,}?[.!?](?=\s|$)/)?.[0] ?? text.slice(0, 200),
    place: artwork.place,
  };
}

export type Notice = ReturnType<typeof describe>;

/** Every published notice, latest first (24 at most, enough for the prototype). */
export const useAllNotices = () =>
  root.useLoaderData({ select: data => data.prototypeNotices }).map(describe);

export const byYear = (a: Notice, b: Notice) => a.year - b.year;

export function byPlace(notices: Notice[]) {
  const groups = new Map<string, { place: NonNullable<Notice['place']>; notices: Notice[] }>();

  for (const notice of notices) {
    if (!notice.place) continue;
    const group = groups.get(notice.place.id) ?? { place: notice.place, notices: [] };
    group.notices.push(notice);
    groups.set(notice.place.id, group);
  }

  return [...groups.values()].sort((a, b) => b.notices.length - a.notices.length);
}

/** The notices list's search box, kept in the URL like the real one. */
export function useNoticeSearch() {
  const params = useSearch({ strict: false });
  const navigate = useNavigate();
  const urlValue = params.search?.toString() ?? '';
  const [value, setValue] = useState(urlValue);
  const debounced = useDebounce(value);
  const pushed = useRef(urlValue);

  useEffect(() => {
    if (debounced === pushed.current) return;
    pushed.current = debounced;
    void navigate({
      to: '/artworks',
      replace: true,
      resetScroll: false,
      search: prev => ({ ...prev, search: debounced || undefined, page: undefined }),
    });
  }, [debounced, navigate]);

  return { value, setValue };
}
