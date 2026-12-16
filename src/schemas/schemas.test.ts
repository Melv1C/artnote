import { describe, expect, it } from 'vite-plus/test';

import { ArtistFormSchema } from './artist/form';
import { PublicArtworkSchema } from './artwork/artwork';
import { ArtworkFormSchema, toArtworkForm } from './artwork/form';
import { MAX_IMAGES_PER_NOTICE } from './image/limits';
import { PlaceFormSchema } from './place/form';
import { PushSubscriptionSchema } from './push-subscription';
import { UserProfileFormSchema } from './user/profile-form';

const audit = {
  createdAt: new Date(),
  updatedAt: new Date(),
  createdById: 'u1',
  updatedById: 'u1',
};

describe('a public notice', () => {
  const row = {
    id: 'a1',
    title: 'La Mort de Marat',
    creationYear: '1793',
    medium: null,
    dimensions: null,
    notice: null,
    sources: null,
    status: 'PUBLISHED',
    publishedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    writerId: 'u1',
    placeId: 'p1',
    place: {
      id: 'p1',
      name: 'MRBAB',
      type: 'MUSEUM',
      address: null,
      city: 'Bruxelles',
      country: 'Belgique',
      latitude: 50.84,
      longitude: 4.36,
      website: null,
      description: null,
      ...audit,
    },
    viewCount: 12,
    lastViewedAt: new Date(),
    images: [],
    artists: [
      {
        artist: {
          id: 'ar1',
          firstName: 'Jacques-Louis',
          lastName: 'David',
          birthDate: null,
          deathDate: null,
          biography: null,
          ...audit,
        },
      },
    ],
    writer: { id: 'u1', name: 'Ada', image: null, email: 'ada@example.com', role: 'admin' },
  };

  const notice = PublicArtworkSchema.parse(row);

  it('keeps only the public fields of the notice and its writer', () => {
    expect(notice.writer).toStrictEqual({ id: 'u1', name: 'Ada', image: null });
    expect(notice).not.toHaveProperty('writerId');
    expect(notice).not.toHaveProperty('viewCount');
    expect(notice).not.toHaveProperty('lastViewedAt');
  });

  it('drops the audit ids of its place and artists', () => {
    expect(notice.place).not.toHaveProperty('createdById');
    expect(notice.place).not.toHaveProperty('updatedById');
    expect(notice.artists[0]?.artist).not.toHaveProperty('createdById');
    expect(notice.artists[0]?.artist).not.toHaveProperty('updatedById');
  });
});

describe('the notice form', () => {
  const form = {
    title: 'Marat',
    creationYear: null,
    medium: null,
    dimensions: null,
    notice: null,
    sources: null,
    status: 'DRAFT',
    placeId: null,
    artistIds: [],
  };

  const attachment = { imageId: 'img1', sortOrder: 0, isMain: true, legend: null, source: null };

  const images = (count: number) =>
    Array.from({ length: count }, (_, sortOrder) => ({
      ...attachment,
      imageId: `img${sortOrder}`,
      sortOrder,
    }));

  const parse = (count: number) =>
    ArtworkFormSchema.safeParse({ ...form, images: images(count) }).success;

  const parseWith = (values: object) =>
    ArtworkFormSchema.safeParse({ ...form, images: [], ...values });

  it('drops the image details the editor sends along with each attachment', () => {
    const parsed = ArtworkFormSchema.parse({
      ...form,
      images: [{ ...attachment, image: { id: 'img1', url: 'https://evil.example/x.png' } }],
    });

    expect(parsed.images).toStrictEqual([attachment]);
  });

  it('accepts no more images than the editor lets a writer attach', () => {
    expect(parse(MAX_IMAGES_PER_NOTICE)).toBe(true);
    expect(parse(MAX_IMAGES_PER_NOTICE + 1)).toBe(false);
  });

  it('rejects an artist or an image given twice', () => {
    expect(parseWith({ artistIds: ['ar1', 'ar1'] }).success).toBe(false);

    expect(parseWith({ images: [attachment, { ...attachment, sortOrder: 1 }] }).success).toBe(
      false,
    );
  });

  it('submits the editor’s chosen artists and place as ids', () => {
    const { placeId: _placeId, artistIds: _artistIds, ...values } = form;

    const submitted = toArtworkForm({
      ...values,
      status: 'DRAFT',
      images: [],
      artists: [
        { id: 'ar1', firstName: 'Hubert', lastName: 'van Eyck' },
        { id: 'ar2', firstName: 'Jan', lastName: 'van Eyck' },
      ],
      place: { id: 'p1', name: 'Cathédrale Saint-Bavon', city: 'Gand', country: 'Belgique' },
    });

    expect(submitted).toMatchObject({ artistIds: ['ar1', 'ar2'], placeId: 'p1' });
    expect(submitted).not.toHaveProperty('artists');
    expect(submitted).not.toHaveProperty('place');

    expect(
      toArtworkForm({ ...values, status: 'DRAFT', images: [], artists: [], place: null }),
    ).toMatchObject({ artistIds: [], placeId: null });
  });
});

const profile = (cv: string) => UserProfileFormSchema.safeParse({ name: 'Ada', cv }).success;

describe('the profile form', () => {
  it('only accepts https links as CV', () => {
    expect(profile('https://ada.example/cv.pdf')).toBe(true);
    expect(profile('')).toBe(true);
    expect(profile('javascript:alert(1)')).toBe(false);
    expect(profile('http://ada.example')).toBe(false);
  });
});

describe('the place form', () => {
  const place = { name: 'MSK Gent', type: 'MUSEUM' };

  const issues = (input: object) =>
    PlaceFormSchema.safeParse({ ...place, ...input }).error?.issues.map(issue => issue.message);

  it('reads a full position from form strings', () => {
    const parsed = PlaceFormSchema.parse({ ...place, latitude: '51.04', longitude: '3.72' });

    expect(parsed.latitude).toBe(51.04);
    expect(parsed.longitude).toBe(3.72);
  });

  it('refuses a missing latitude or longitude, saying the position is missing', () => {
    expect(issues({ latitude: '51.04', longitude: '' })).toStrictEqual([
      'Position manquante : indiquez la longitude',
    ]);

    expect(issues({ longitude: '3.72' })).toStrictEqual([
      'Position manquante : indiquez la latitude',
    ]);
  });
});

describe('the artist form', () => {
  const artist = { firstName: 'Pieter', lastName: 'Bruegel' };

  it('trims the spaces around a date', () => {
    expect(ArtistFormSchema.parse({ ...artist, deathDate: ' 1569 ' }).deathDate).toBe('1569');
  });

  it('takes an artist known by a single name, without a last name', () => {
    expect(ArtistFormSchema.parse({ firstName: 'Giotto', lastName: '' }).lastName).toBe('');
    expect(ArtistFormSchema.safeParse({ firstName: '', lastName: 'Giotto' }).success).toBe(false);
  });
});

describe('a push subscription', () => {
  const subscription = {
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
    expirationTime: null,
    keys: { p256dh: `B${'a'.repeat(86)}`, auth: 'b'.repeat(22) },
  };

  it('accepts a browser subscription', () => {
    expect(PushSubscriptionSchema.parse(subscription)).toStrictEqual({
      endpoint: subscription.endpoint,
      keys: subscription.keys,
    });
  });

  it('accepts the push services of Chrome, Firefox, Safari and Edge', () => {
    for (const endpoint of [
      'https://fcm.googleapis.com/fcm/send/abc123',
      'https://updates.push.services.mozilla.com/wpush/v2/abc123',
      'https://web.push.apple.com/abc123',
      'https://wns2-par02p.notify.windows.com/w/?token=abc123',
    ]) {
      expect(PushSubscriptionSchema.safeParse({ ...subscription, endpoint }).success).toBe(true);
    }
  });

  it('refuses an endpoint on any other host', () => {
    for (const endpoint of [
      'https://push.example.com/abc123',
      'https://fcm.googleapis.com.example.com/fcm/send/abc123',
      'https://evilnotify.windows.com/w/',
      'https://fcm.googleapis.com@example.com/fcm/send/abc123',
      'https://localhost/abc123',
    ]) {
      expect(
        PushSubscriptionSchema.safeParse({ ...subscription, endpoint }).error?.issues,
      ).toStrictEqual([expect.objectContaining({ message: 'Service de notification inconnu' })]);
    }
  });

  it('refuses an endpoint that is not https, or too long', () => {
    for (const endpoint of [
      'http://fcm.googleapis.com/fcm/send/abc123',
      'javascript:alert(1)',
      'not a url',
      `https://fcm.googleapis.com/fcm/send/${'a'.repeat(1000)}`,
    ]) {
      expect(PushSubscriptionSchema.safeParse({ ...subscription, endpoint }).success).toBe(false);
    }
  });

  it('refuses keys of the wrong length', () => {
    expect(
      PushSubscriptionSchema.safeParse({
        ...subscription,
        keys: { ...subscription.keys, auth: 'b' },
      }).success,
    ).toBe(false);
  });
});
