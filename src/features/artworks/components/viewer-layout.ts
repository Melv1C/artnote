const GAP = 8;

interface Controls {
  previous: Element | null;
  next: Element | null;
  topBar: Element | null;
  captionBox: Element | null;
}

/**
 * Where `image` shows inside `screen` unzoomed, the part of the screen the viewer's `controls`
 * leave free, and the screen's size, in the screen's own pixels: `fitDetail`'s input.
 */
export function viewerLayout(screen: HTMLElement, image: Element, controls: Controls) {
  const frame = screen.getBoundingClientRect();
  const k = frame.width / screen.offsetWidth;

  const local = (element: Element) => {
    const rect = element.getBoundingClientRect();

    return {
      left: (rect.left - frame.left) / k,
      top: (rect.top - frame.top) / k,
      right: (rect.right - frame.left) / k,
      bottom: (rect.bottom - frame.top) / k,
      width: rect.width / k,
      height: rect.height / k,
    };
  };

  const size = { width: screen.offsetWidth, height: screen.offsetHeight };
  const left = controls.previous ? local(controls.previous).right + GAP : 0;
  const right = controls.next ? local(controls.next).left - GAP : size.width;
  const top = (controls.topBar ? local(controls.topBar).bottom : 0) + GAP;
  const bottom = (controls.captionBox ? local(controls.captionBox).top : size.height) - GAP;

  return {
    image: local(image),
    free: { left, top, width: right - left, height: bottom - top },
    frame: size,
  };
}
