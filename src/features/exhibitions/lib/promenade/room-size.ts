/** The room's measures: 1.5 units is 1 cm, x to the right, y up from the eye, z ahead from the door. */
export const ROOM = {
  half: 450,
  eye: 240,
  top: 330,
  jamb: 40,
  door: { half: 120, top: 135 },
} as const;

/** The room's height, and the height of its middle from the eye. */
export const HEIGHT = { full: ROOM.top + ROOM.eye, middle: (ROOM.top - ROOM.eye) / 2 } as const;

/** A panel's text is set `width` px wide and hangs `scale` units per px. */
export const PANEL = { width: 330, maxHeight: 500, scale: 225 / 330, text: 19 } as const;

/** The title of the exhibition above the door: set `width` px wide, one unit per px. */
export const TITLE_SIGN = {
  width: 390,
  maxHeight: 200,
  bottom: ROOM.door.top + 58,
  z: -ROOM.jamb - 2,
} as const;

/** How many screen pixels the horizon stands above the middle of the screen. */
export const RAISED = 43;

/** The colours of the room, the same in both themes. */
export const ROOM_COLOURS = {
  wall: '#8a80a3',
  paper: '#fbfaf7',
  ink: '#241d33',
  trim: '#e0d9cb',
} as const;
