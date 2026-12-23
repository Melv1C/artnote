import { describe, expect, it } from 'vite-plus/test';

import { ROOM } from './room-size';
import { roomSurfaces } from './room-surfaces';
import { planWalk } from './walk';

describe(roomSurfaces, () => {
  it('ends the ground outside where the wooden floor starts', () => {
    const walk = planWalk({ items: [], startText: null });

    const spans = roomSurfaces(walk, { width: 0, height: 0 })
      .filter(({ corner }) => corner[1] === -ROOM.eye)
      .map(({ corner, down }) => [corner[2], corner[2] + down[2]]);

    expect(spans).toStrictEqual([
      [-1600, -ROOM.jamb],
      [-ROOM.jamb, walk.depth],
    ]);
  });
});
