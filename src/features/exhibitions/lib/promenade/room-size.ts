/** The room's measures: 1.5 units is 1 cm, x to the right, y up from the eye, z ahead from the door. */
export const ROOM = {
  half: 450,
  eye: 240,
  top: 195,
  jamb: 40,
  door: { half: 120, top: 135 },
} as const;

/** A panel's text is set `width` px wide and hangs `scale` units per px. */
export const PANEL = { width: 330, maxHeight: 500, scale: 225 / 330, text: 19 } as const;
