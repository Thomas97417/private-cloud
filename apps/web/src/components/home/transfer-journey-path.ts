type Point = { x: number; y: number };

type Stop = {
  preview: HTMLElement;
  target: Element;
  row: HTMLElement;
};

export function findStop(steps: HTMLElement, name: string): Stop | null {
  const preview = steps.querySelector<HTMLElement>(`[data-transfer-preview="${name}"]`);
  const target = preview?.querySelector("[data-transfer-target]");
  const row = preview?.closest("li");
  return preview && target && row ? { preview, target, row } : null;
}

export function clampProgress(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function ease(progress: number) {
  return progress * progress * (3 - 2 * progress);
}

export function center(element: Element): Point {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

export function uploadPosition(from: Point, to: Point, movement: number, bounds: DOMRect): Point {
  return {
    x: from.x - bounds.left + (to.x - from.x) * movement,
    y: from.y - bounds.top + (to.y - from.y) * movement - Math.sin(Math.PI * movement) * 20,
  };
}

function curve(bounds: DOMRect, from: Stop, to: Stop) {
  const start = center(from.target);
  const end = center(to.target);
  const x1 = start.x - bounds.left;
  const y1 = start.y - bounds.top;
  const x2 = end.x - bounds.left;
  const y2 = end.y - bounds.top;
  const a = from.preview.getBoundingClientRect();
  const b = to.preview.getBoundingClientRect();

  if (Math.abs(a.left - b.left) < 1) {
    // Loop around the copy in the right gutter on stacked layouts.
    const gutter = bounds.width - 4;
    const leave = a.bottom - bounds.top + 50;
    const enter = b.top - bounds.top - 30;
    return `M${x1} ${y1} C${x1} ${leave} ${gutter} ${leave - 68} ${gutter} ${leave}
      V${enter} C${gutter} ${enter + 56} ${x2} ${enter - 10} ${x2} ${y2}`;
  }

  // Cross the gap between rows, clear of both headings.
  const top = from.row.getBoundingClientRect().bottom - bounds.top;
  const bottom = to.row.getBoundingClientRect().top - bounds.top;
  const column = b.left + b.width / 2 - bounds.left;
  return `M${x1} ${y1} C${x1} ${bottom} ${column} ${top} ${x2} ${y2}`;
}

export function connectStops(steps: HTMLElement, from: Stop, to: Stop) {
  const line = steps.querySelector(`[data-transfer-line="${to.preview.dataset.transferPreview}"]`);
  const path = line?.querySelector("path");
  const light = line?.querySelector("use");
  if (!path || !light) return null;

  let length = 0;
  return {
    measure(bounds: DOMRect) {
      path.setAttribute("d", curve(bounds, from, to));
      length = path.getTotalLength();
    },
    illuminate(progress: number) {
      light.setAttribute("stroke-dashoffset", String(1 - progress));
    },
    position(progress: number) {
      return path.getPointAtLength(progress * length);
    },
  };
}
