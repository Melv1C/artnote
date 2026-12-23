import { RAISED, TITLE_SIGN } from './room-size';
import { cameraAt, type Walk } from './walk';

/** Where the title above the door is on the screen of a reader at the entrance, in px. */
export function titleOnScreen(walk: Walk, view: { width: number; height: number }) {
  const { lens, z } = cameraAt(walk, 0, view);
  const scale = lens / (TITLE_SIGN.z - z);

  return {
    width: TITLE_SIGN.width * scale,
    bottom: view.height / 2 - RAISED - TITLE_SIGN.bottom * scale,
  };
}
