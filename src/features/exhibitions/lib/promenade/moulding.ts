type Point = readonly [out: number, up: number];

/** A moulding cut across: each point's distance out from the opening, and off the wall. */
export type Section = readonly [Point, ...Point[], Point];

/** The frames of the paintings. */
export const FRAMES = {
  gilt: [
    [0, 3],
    [0, 5.5],
    [1, 6.2],
    [1.6, 5.2],
    [5, 5.4],
    [5.6, 7],
    [6.4, 9.4],
    [7.7, 11],
    [8.9, 11.2],
    [9.8, 10],
    [10.2, 7.4],
    [10.3, 0],
  ],
  walnut: [
    [0, 3],
    [0, 8],
    [0.6, 9],
    [2.5, 8.4],
    [5, 6.6],
    [6.2, 6.2],
    [6.8, 5],
    [6.9, 0],
  ],
} as const satisfies Record<string, Section>;

/** The moulding around the door, as deep as its wall. */
export const ARCHITRAVE = [
  [0, -40],
  [0, 5],
  [12, 5],
  [13, 8],
  [27, 8],
  [29, 13],
  [35, 14],
  [36, 0],
] as const satisfies Section;

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

/** The frame of the stop at `index`: one in three is of walnut, the others are gilt. */
export const frameAt = (index: number) => (index % 3 === 1 ? 'walnut' : 'gilt');

/** How far a moulding reaches out from its opening. */
export const reachOf = (section: Section) => Math.max(...section.map(([out]) => out));

/**
 * The triangles of a moulding around an opening, mitred at the corners: x, y and z of each point,
 * from the middle of the opening.
 */
export function mouldingPoints({
  width,
  height,
  section,
}: {
  width: number;
  height: number;
  section: Section;
}) {
  const place = ([x, y]: readonly [number, number], [out, up]: Point) => [
    x * (width / 2 + out),
    y * (height / 2 + out),
    up,
  ];

  return section.slice(1).flatMap((far, index) => {
    const near = section[index];

    return CORNERS.flatMap((from, side) => {
      const to = CORNERS[(side + 1) % CORNERS.length];
      const [a, b] = [place(from, near), place(to, near)];
      const [c, d] = [place(to, far), place(from, far)];

      return [a, d, c, a, c, b].flat();
    });
  });
}
