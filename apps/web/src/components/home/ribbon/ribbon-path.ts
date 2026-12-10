export const ribbonAnchors = ["hero", "send", "share", "receive", "finish"] as const;

type Bounds = Pick<DOMRect, "left" | "top" | "width" | "height">;
type Anchors = Record<(typeof ribbonAnchors)[number], Bounds>;

export type Position = { x: number; y: number };

type Waypoint = Position & { width: number };

export type RibbonPoint = Waypoint & { dx: number; dy: number; distance: number };

function inPanel(bounds: Bounds, x: number, y: number, width: number): Waypoint {
  return {
    x: bounds.left + bounds.width * x,
    y: bounds.top + bounds.height * y,
    width,
  };
}

function stackedRoute(anchors: Anchors, rail: number): Waypoint[] {
  const { send, share, receive, finish } = anchors;
  const enter = (panel: Bounds): Waypoint => ({ x: rail - 5, y: panel.top - 29, width: 0.39 });
  const leave = (panel: Bounds): Waypoint => ({
    x: rail,
    y: panel.top + panel.height + 35,
    width: 0.38,
  });

  // Keep the ribbon in the margin while it passes the copy.
  return [
    enter(send),
    inPanel(send, 0.48, 0.50, 0.88),
    inPanel(send, 0.70, 0.89, 0.66),
    leave(send),
    enter(share),
    inPanel(share, 0.36, 0.52, 0.92),
    inPanel(share, 0.62, 0.87, 0.70),
    leave(share),
    enter(receive),
    inPanel(receive, 0.55, 0.51, 0.86),
    inPanel(receive, 0.75, 0.87, 0.65),
    leave(receive),
    enter(finish),
  ];
}

function alternatingRoute(anchors: Anchors, rail: number): Waypoint[] {
  const { send, share, receive } = anchors;

  return [
    { x: rail, y: send.top - 74, width: 0.70 },
    inPanel(send, 0.66, 0.47, 0.92),
    inPanel(send, 0.32, 0.85, 0.83),
    inPanel(share, 0.46, 0.45, 0.94),
    inPanel(share, 0.37, 0.66, 0.87),
    inPanel(share, 0.62, 0.92, 0.86),
    inPanel(receive, 0.46, 0.23, 0.94),
    inPanel(receive, 0.64, 0.64, 0.85),
    inPanel(receive, 0.61, 0.97, 0.74),
  ];
}

export function createRibbonPath(
  anchors: Anchors,
  origin: Position,
  destination: Position,
  viewportWidth: number,
) {
  const { hero, send, share } = anchors;
  const stacked = Math.abs(send.left - share.left) < 1;
  const rail = Math.min(
    viewportWidth - (stacked ? 15 : 30),
    Math.max(hero.left + hero.width, send.left + send.width) + 32,
  );

  return sampleCurve([
    { ...origin, width: 0.84 },
    { x: rail, y: hero.top + hero.height + 36, width: stacked ? 0.38 : 0.74 },
    ...(stacked ? stackedRoute(anchors, rail) : alternatingRoute(anchors, rail)),
    { ...destination, width: 0.68 },
  ]);
}

function sampleCurve(waypoints: Waypoint[]) {
  // Limit tangents to keep the curve from overshooting into the copy. A
  // quintic joins the waypoints with matching tangents and curvature.
  const slopes = waypoints.slice(1).map((next, index) => {
    const current = waypoints[index];
    return (next.x - current.x) / (next.y - current.y);
  });
  const tangents = waypoints.map((_, index) => {
    const before = slopes[index - 1];
    const after = slopes[index];
    if (before === undefined) return after * 2.12;
    if (after === undefined) return before * 1.1;
    if (before * after <= 0) return 0;
    const harmonic = (2 * before * after) / (before + after);
    return Math.sign(harmonic) * Math.min(Math.abs(harmonic), Math.abs(before) * 1.2, Math.abs(after) * 1.2);
  });
  const points: RibbonPoint[] = [];
  let distance = 0;

  for (let index = 0; index < waypoints.length - 1; index += 1) {
    const from = waypoints[index];
    const to = waypoints[index + 1];
    const rise = to.y - from.y;
    const run = to.x - from.x;
    const startSlope = tangents[index] * rise;
    const endSlope = tangents[index + 1] * rise;
    const cubic = 10 * run - 6 * startSlope - 4 * endSlope;
    const quartic = 8 * startSlope + 7 * endSlope - 15 * run;
    const quintic = 6 * run - 3 * startSlope - 3 * endSlope;
    const segments = Math.max(4, Math.ceil(Math.hypot(run, rise) / 4));

    for (let step = index === 0 ? 0 : 1; step <= segments; step += 1) {
      const t = step / segments;
      const x = from.x + t * (startSlope + t * t * (cubic + t * (quartic + t * quintic)));
      const y = from.y + t * rise;
      const slope = (startSlope + t * t * (3 * cubic + t * (4 * quartic + t * 5 * quintic))) / rise;
      const tangentLength = Math.hypot(slope, 1);
      const previous = points.at(-1);
      if (previous) distance += Math.hypot(x - previous.x, y - previous.y);

      const ease = t * t * (3 - 2 * t);
      const width = from.width + (to.width - from.width) * ease;
      points.push({ x, y, dx: slope / tangentLength, dy: 1 / tangentLength, distance, width });
    }
  }

  return points;
}

export function distanceAtHeight(points: RibbonPoint[], height: number) {
  if (height <= points[0].y) return 0;
  const next = points.findIndex((point) => point.y >= height);
  if (next < 0) return points[points.length - 1].distance;

  const before = points[next - 1];
  const after = points[next];
  return before.distance + (after.distance - before.distance) * (height - before.y) / (after.y - before.y);
}
