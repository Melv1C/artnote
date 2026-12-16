import { describe, expect, it } from 'vite-plus/test';

import { ImageSchema } from '@/schemas/image/image';

describe('@/lib/zod', () => {
  it('gives every schema French default messages', () => {
    const result = ImageSchema.shape.url.safeParse('not a url');

    expect(result.error?.issues[0]?.message).toMatch(/invalide/iu);
  });
});
