import { addBench, layOak } from '@/features/exhibitions/components/promenade/room/floor';
import type { Materials } from '@/features/exhibitions/components/promenade/room/materials';
import type { Stage } from '@/features/exhibitions/components/promenade/room/stage';
import type { Pool } from '@/features/exhibitions/components/promenade/room/textures/light';
import { type Hall, placeOnWall } from '@/features/exhibitions/lib/hall/plan';

/** Lays the floor of « La salle » and puts its benches. Returns the boards. */
export function layHallFloor(
  stage: Stage,
  materials: Materials,
  { width, depth, paintings, partitions, benches }: Hall,
) {
  const spots = paintings.map(painting => {
    const [across, along] = [painting.width * 0.8 + 60, 190];
    const isAcross = Math.abs(Math.cos(painting.yaw)) > 0.5;

    return {
      ...placeOnWall(painting, 0, 90),
      width: isAcross ? across : along,
      depth: isAcross ? along : across,
      strength: 0.24,
    };
  }) satisfies Pool[];

  const shadows = [
    ...partitions.map(partition => ({
      ...partition,
      width: partition.width * 0.62,
      depth: 80,
      strength: -0.6,
    })),
    ...benches.map(bench => ({ ...bench, width: 150, depth: 62, strength: -0.75 })),
  ] satisfies Pool[];

  for (const { x, ahead } of benches) {
    addBench(stage, materials, { x, ahead, isAcross: true });
  }

  return layOak(stage, { width, depth, pools: [...spots, ...shadows] });
}
