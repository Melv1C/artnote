import { describe, expect, it } from 'vite-plus/test';

import {
  exhibitionNotification,
  isGoneSubscription,
  isNewPublication,
  noticeNotification,
} from './notice-notification';

describe(isNewPublication, () => {
  const date = new Date('2026-12-08');

  it('is true when a notice gets its first publication date', () => {
    expect(isNewPublication(null, date)).toBe(true);
  });

  it('is false when a published notice keeps its date, or a notice has none', () => {
    expect(isNewPublication(date, date)).toBe(false);
    expect(isNewPublication(null, null)).toBe(false);
    expect(isNewPublication(date, null)).toBe(false);
  });
});

const vanEyck = (firstName: string) => ({ artist: { firstName, lastName: 'van Eyck' } });

describe(noticeNotification, () => {
  it('names the notice and its artists, shows the main image and links to the notice', () => {
    expect(
      noticeNotification({
        id: 'notice-1',
        title: 'L’Adoration de l’Agneau mystique',
        artists: [vanEyck('Hubert'), vanEyck('Jan')],
        images: [
          { isMain: false, image: { url: 'https://example.com/detail.jpg' } },
          { isMain: true, image: { url: 'https://example.com/main.jpg' } },
        ],
      }),
    ).toStrictEqual({
      title: 'Nouvelle notice',
      body: 'L’Adoration de l’Agneau mystique\nHubert van Eyck et Jan van Eyck',
      image: 'https://example.com/main.jpg',
      url: '/artworks/notice-1/l-adoration-de-l-agneau-mystique?utm_source=push',
    });
  });

  it('leaves out the artists and the image a notice does not have', () => {
    expect(
      noticeNotification({ id: 'n', title: 'Sans titre', artists: [], images: [] }),
    ).toStrictEqual({
      title: 'Nouvelle notice',
      body: 'Sans titre',
      image: undefined,
      url: '/artworks/n/sans-titre?utm_source=push',
    });
  });
});

describe(exhibitionNotification, () => {
  it('names the exhibition, shows its cover and links to it', () => {
    expect(
      exhibitionNotification({
        id: 'exhibition-1',
        title: 'Les primitifs flamands',
        cover: null,
        items: [
          { image: { url: 'https://example.com/first.jpg' } },
          { image: { url: 'https://example.com/second.jpg' } },
        ],
      }),
    ).toStrictEqual({
      title: 'Nouvelle exposition',
      body: 'Les primitifs flamands',
      image: 'https://example.com/first.jpg',
      url: '/expositions/exhibition-1?utm_source=push',
    });
  });
});

describe(isGoneSubscription, () => {
  it('is true for the statuses a push service gives an expired subscription', () => {
    expect(isGoneSubscription(404)).toBe(true);
    expect(isGoneSubscription(410)).toBe(true);
  });

  it('is false for other failures', () => {
    expect(isGoneSubscription(429)).toBe(false);
    expect(isGoneSubscription(500)).toBe(false);
    expect(isGoneSubscription(undefined)).toBe(false);
  });
});
