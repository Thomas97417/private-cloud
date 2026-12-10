import { distanceAtHeight, pointAtDistance } from "./transfer-path";
import type { TransferPoint } from "./transfer-path";

const colors = [
  { violet: "149 108 218", pale: "222 204 253", ink: "107 65 177" },
  { violet: "155 132 222", pale: "231 225 251", ink: "111 85 176" },
  { violet: "111 134 216", pale: "224 232 255", ink: "78 102 181" },
];

type Particle = {
  offset: number;
  speed: number;
  length: number;
  drift: number;
  shimmer: number;
  color: number;
};

type View = {
  width: number;
  height: number;
  sliceTop: number;
  revealed: number;
  seconds: number;
  elapsed: number;
  dark: boolean;
};

function createParticles(length: number, spacing: number): Particle[] {
  let seed = 12763;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const count = Math.ceil(length / spacing);
  return Array.from({ length: count }, (_, index) => ({
    offset: ((index + random()) / count) * length,
    speed: 128 + random() * 119,
    length: 49 + random() * 54,
    drift: random() * 2 - 1,
    shimmer: random() * Math.PI * 2,
    color: Math.floor(random() * colors.length),
  }));
}

export function createParticleRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return null;

  let length = 0;
  let spacing = 0;
  let particles: Particle[] = [];

  return (points: TransferPoint[], view: View) => {
    const { width, height, sliceTop, revealed, seconds, elapsed, dark } = view;
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    context.clearRect(0, 0, width, height);
    if (!revealed) return false;

    const total = points[points.length - 1].distance;
    const compact = width < 640;
    const nextSpacing = compact ? 53 : 46;
    if (total !== length || nextSpacing !== spacing) {
      length = total;
      spacing = nextSpacing;
      particles = createParticles(length, spacing);
    }

    const from = distanceAtHeight(points, sliceTop - 48);
    const to = distanceAtHeight(points, sliceTop + height + 48);
    const spread = compact ? 19 : 39;
    const scale = compact ? 0.68 : 1;
    const wholePath = revealed >= total;
    let reachedDestination = false;

    const position = (distance: number, lane: number) => {
      const point = pointAtDistance(points, distance);
      const envelope = Math.min(1, distance / 90, (total - distance) / 110);
      const offset = lane * envelope * point.spread * spread;
      return { x: point.x - point.dy * offset, y: point.y + point.dx * offset - sliceTop };
    };

    for (const particle of particles) {
      const size = particle.length * scale;
      // Let the tail follow the head all the way into the screen before
      // recycling the streak at the source.
      const distance = (particle.offset + seconds * particle.speed) % (total + size);
      const head = Math.min(distance, total);
      const tail = Math.max(0, distance - size);
      if (head < from || tail > to || head > revealed || head <= tail) continue;

      if (wholePath && distance >= total - 4 && distance - elapsed * particle.speed < total) {
        reachedDestination = true;
      }

      const fadeIn = Math.min(1, distance / 35);
      const fadeOut = wholePath
        ? 1 - Math.max(0, distance - total) / size
        : Math.min(1, (revealed - head) / 89);
      const alpha = (0.77 + 0.17 * Math.sin(seconds * 1.8 + particle.shimmer)) * fadeIn * fadeOut;
      if (alpha < 0.01) continue;

      const lane = particle.drift + 0.09 * Math.sin(seconds * 1.4 + particle.shimmer);
      const start = position(tail, lane);
      const end = position(head, lane);
      const color = colors[particle.color];
      const gradient = context.createLinearGradient(start.x, start.y, end.x, end.y);
      gradient.addColorStop(0, "transparent");
      gradient.addColorStop(0.54, `rgb(${color.violet} / 0.31)`);
      gradient.addColorStop(1, `rgb(${dark ? color.pale : color.ink} / 0.98)`);

      context.globalAlpha = alpha;
      context.strokeStyle = gradient;
      context.lineWidth = compact ? 0.84 : 1.08;
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(start.x, start.y);
      for (let step = 1; step < 7; step += 1) {
        const point = position(tail + (head - tail) * step / 7, lane);
        context.lineTo(point.x, point.y);
      }
      context.lineTo(end.x, end.y);
      context.stroke();
    }

    context.globalAlpha = 1;
    return reachedDestination;
  };
}
