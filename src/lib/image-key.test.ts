import { describe, expect, it } from 'vite-plus/test';
import { imageKey } from './image-key';

const publicUrl = 'https://files.artnote.melvyn.be/artnote';
const prefix = 'avatars/u1-';

describe('imageKey', () => {
  it('gives the key of an image this app uploaded with the prefix', () => {
    expect(imageKey(`${publicUrl}/avatars/u1-1f0c.png`, publicUrl, prefix)).toBe(
      'avatars/u1-1f0c.png',
    );
  });

  it('refuses an image outside our bucket', () => {
    expect(imageKey('https://lh3.googleusercontent.com/avatars/u1-a.png', publicUrl, prefix)).toBe(
      null,
    );
    expect(imageKey(`${publicUrl}-old/avatars/u1-a.png`, publicUrl, prefix)).toBe(null);
  });

  it("refuses another reader's avatar and other folders of our bucket", () => {
    expect(imageKey(`${publicUrl}/avatars/u2-a.png`, publicUrl, prefix)).toBe(null);
    expect(imageKey(`${publicUrl}/artworks/u1-a.png`, publicUrl, prefix)).toBe(null);
    expect(imageKey(`${publicUrl}/avatars/u1-/../artworks/a.png`, publicUrl, prefix)).toBe(null);
  });

  it('refuses a missing image', () => {
    expect(imageKey(null, publicUrl, prefix)).toBe(null);
  });
});
