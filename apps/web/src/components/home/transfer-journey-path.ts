type Point = { x: number; y: number };

type Stop = Point & {
  preview: DOMRect;
  row: DOMRect;
};

function between(start: number, end: number, progress: number) {
  return start + (end - start) * progress;
}

export function clampProgress(value: number) {
  return Math.max(0, Math.min(1, value));
}

function ease(value: number) {
  const progress = clampProgress(value);
  return progress * progress * (3 - 2 * progress);
}

export function center(element: Element): Point {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

export function uploadPosition(from: Point, to: Point, progress: number): Point {
  const movement = ease(progress);
  return {
    x: between(from.x, to.x, movement),
    y: between(from.y, to.y, movement) - Math.sin(Math.PI * movement) * 20,
  };
}

export function scrollProgress(from: Stop, to: Stop, viewportHeight: number) {
  const distance = to.y - from.y;
  // Arrive below the departure line to leave room to read each step before the next flight.
  const dwell = Math.min(viewportHeight * 0.16, distance * 0.32);
  const departureLine = viewportHeight * 0.51 - dwell / 2;
  return clampProgress((departureLine - from.y) / (distance - dwell));
}

export function journeyPosition(from: Stop, to: Stop, progress: number, rightEdge: number): Point {
  const y = between(from.y, to.y, progress);

  if (Math.abs(from.preview.left - to.preview.left) < 1) {
    // On stacked layouts the file passes the next description in the right gutter.
    const gutter = rightEdge - 7;
    const leave = ease((y - from.y) / (from.preview.bottom - from.y));
    const enter = ease((y - to.preview.top) / (to.y - to.preview.top));
    return { x: between(between(from.x, gutter, leave), to.x, enter), y };
  }

  const turnStart = Math.max(from.y, from.row.bottom - 42);
  const turnEnd = Math.min(to.y, to.row.top + 42);
  return { x: between(from.x, to.x, ease((y - turnStart) / (turnEnd - turnStart))), y };
}
