import type { RibbonPoint } from "./ribbon-path";

export const ribbonColumns = 9;
export const vertexSize = 7;

const emptyMesh = new Float32Array();

type RibbonView = {
  width: number;
  height: number;
  sliceTop: number;
  distance: number;
  reducedMotion: boolean;
};

function pointAtDistance(from: RibbonPoint, to: RibbonPoint, distance: number): RibbonPoint {
  const ratio = (distance - from.distance) / (to.distance - from.distance);
  return {
    x: from.x + (to.x - from.x) * ratio,
    y: from.y + (to.y - from.y) * ratio,
    dx: from.dx + (to.dx - from.dx) * ratio,
    dy: from.dy + (to.dy - from.dy) * ratio,
    width: from.width + (to.width - from.width) * ratio,
    distance,
  };
}

function smooth(value: number) {
  const ratio = Math.max(0, Math.min(1, value));
  return ratio * ratio * (3 - 2 * ratio);
}

export function createRibbonMesh(points: RibbonPoint[], view: RibbonView) {
  const { width, height, sliceTop, distance: revealed, reducedMotion } = view;
  const last = points.at(-1);
  if (!last || !revealed || last.y < sliceTop - 48) return emptyMesh;

  const tipIndex = points.findIndex((point) => point.distance > revealed);
  const end = tipIndex < 0 ? points.length - 1 : tipIndex;
  const tip = tipIndex < 0 ? last : pointAtDistance(points[end - 1], points[end], revealed);
  const firstInSlice = points.findIndex((point) => point.y >= sliceTop - 48);
  const start = Math.max(0, firstInSlice - 1);
  const firstBelow = points.findIndex((point) => point.y > sliceTop + height + 48);
  const stop = firstBelow < 0 ? end : Math.min(end, firstBelow);
  if (stop <= start) return emptyMesh;

  const vertices = new Float32Array((stop - start + 1) * ribbonColumns * vertexSize);
  const baseWidth = Math.max(21, Math.min(38, width * 0.033));
  const phase = reducedMotion ? 0 : revealed * 0.0048;
  const approaching = smooth((last.distance - tip.distance) / 56);
  let offset = 0;

  for (let row = start; row <= stop; row += 1) {
    const { x, y, dx, dy, distance, width: widthScale } = row === end ? tip : points[row];
    const wave = distance / 158;
    const roll = 0.8 * Math.sin(wave - phase) + 0.19 * Math.sin(wave * 0.6 + 0.7);
    const sine = Math.sin(roll);
    const cosine = Math.cos(roll);
    const origin = smooth(distance / 61);
    const head = smooth((tip.distance - distance) / 54);
    const tail = smooth((last.distance - distance) / 75);
    const opacity = smooth(distance / 24) * (1 - approaching * (1 - head));
    const edgeRoom = Math.max(0, Math.min(x, width - x) - 2);
    const halfWidth = Math.min(baseWidth * widthScale / 2, edgeRoom * 0.8) *
      (0.32 + 0.68 * origin) * (0.35 + 0.65 * head);
    const drift = Math.min(halfWidth * 0.22, edgeRoom * 0.15) *
      origin * tail * Math.sin(wave * 1.12 - phase);
    const centerX = x - dy * drift;
    const centerY = y - sliceTop + dx * drift;

    for (let column = 0; column < ribbonColumns; column += 1) {
      const across = (2 * column) / (ribbonColumns - 1) - 1;
      const crown = 0.24 * (1 - across * across);
      const side = halfWidth * (across * cosine - crown * sine);
      const along = halfWidth * 0.12 * sine * across;
      const crownSlope = -0.48 * across;
      const sideSlope = cosine - crownSlope * sine;
      const depthSlope = sine + crownSlope * cosine;

      vertices[offset++] = centerX - dy * side + dx * along;
      vertices[offset++] = centerY + dx * side + dy * along;
      vertices[offset++] = dy * depthSlope;
      vertices[offset++] = dx * depthSlope;
      vertices[offset++] = sideSlope;
      vertices[offset++] = across;
      vertices[offset++] = opacity;
    }
  }

  return vertices;
}
