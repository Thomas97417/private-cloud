/**
 * Adapted from React Bits Pixel Card by David Haz.
 * https://www.reactbits.dev/components/pixel-card
 * React Bits license: /licenses/react-bits-lightfall.txt
 */
import { useEffect, useRef } from "react";

const colors = ["#fecdd3", "#fda4af", "#e11d48"];
const gap = 7;
const pixelSize = 3.2;
const speed = 80;

function buildPixels(width: number, height: number) {
  const pixels = [];
  const spread = Math.max(1, Math.hypot(width, height));

  for (let x = gap / 2; x < width; x += gap) {
    for (let y = gap / 2; y < height; y += gap) {
      const distance = Math.hypot(width - x, y) / spread;
      pixels.push({
        x,
        y,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: pixelSize * (0.25 + 0.75 * Math.random()),
        delay: 520 * distance + 70 * Math.random(),
        phase: Math.random() * 2 * Math.PI,
        rate: 0.55 + 0.9 * Math.random(),
        presence: 0,
      });
    }
  }
  return pixels;
}

export function PixelCardEffect() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const card = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !card || !ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pixels: ReturnType<typeof buildPixels> = [];
    let hovered = false;
    let focused = false;
    let active = false;
    let changedAt = 0;
    let frameId = 0;
    let previousFrame = 0;
    let width = 0;
    let height = 0;
    let ratio = 0;

    const draw = (now: number, delta: number) => {
      ctx.clearRect(0, 0, width, height);
      let settling = false;
      const reduced = motion.matches;

      for (const pixel of pixels) {
        if (reduced) {
          pixel.presence = 0;
        } else if (active && now - changedAt >= pixel.delay) {
          pixel.presence = Math.min(1, pixel.presence + delta / 185);
        } else if (!active) {
          pixel.presence = Math.max(0, pixel.presence - delta / 240);
          settling ||= pixel.presence > 0;
        }

        const wave = Math.sin(pixel.phase + (now / 1000) * (2 + speed / 8) * pixel.rate);
        const radius = (pixel.size / 2) * (0.68 + pixel.presence * (0.35 + wave * 0.27));
        ctx.globalAlpha = 0.35 + pixel.presence * (0.4 + wave * 0.17);
        ctx.fillStyle = pixel.color;
        ctx.beginPath();
        ctx.arc(pixel.x, pixel.y, radius, 0, 2 * Math.PI);
        ctx.fill();
      }

      return settling;
    };

    const resize = () => {
      const nextWidth = canvas.clientWidth;
      const nextHeight = canvas.clientHeight;
      const nextRatio = Math.min(window.devicePixelRatio || 1, 2);
      if (nextWidth === width && nextHeight === height && nextRatio === ratio) return;
      width = nextWidth;
      height = nextHeight;
      ratio = nextRatio;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      pixels = buildPixels(width, height);
      draw(performance.now(), 0);
    };

    const frame = (now: number) => {
      if (!width || !height) {
        frameId = 0;
        return;
      }
      const delta = Math.min(32, Math.max(0, now - previousFrame));
      const settling = draw(now, delta);
      previousFrame = now;
      frameId = active || settling ? requestAnimationFrame(frame) : 0;
    };

    const wake = () => {
      if (motion.matches || frameId !== 0) return;
      previousFrame = performance.now();
      frameId = requestAnimationFrame(frame);
    };

    const update = () => {
      const next = hovered || focused;
      if (next === active) return;
      active = next;
      changedAt = performance.now();
      wake();
    };

    const onEnter = (event: PointerEvent) => {
      hovered = event.pointerType !== "touch";
      update();
    };
    const onLeave = () => {
      hovered = false;
      update();
    };
    const onFocus = (event: FocusEvent) => {
      focused = event.target instanceof Element && event.target.matches(":focus-visible");
      update();
    };
    const onBlur = () => {
      focused = false;
      update();
    };
    const onMotionChange = () => {
      cancelAnimationFrame(frameId);
      frameId = 0;
      draw(performance.now(), 0);
      if (active) wake();
    };

    const dimensions = new ResizeObserver(resize);
    dimensions.observe(canvas);
    card.addEventListener("pointerenter", onEnter);
    card.addEventListener("pointerleave", onLeave);
    card.addEventListener("focusin", onFocus);
    card.addEventListener("focusout", onBlur);
    motion.addEventListener("change", onMotionChange);

    return () => {
      dimensions.disconnect();
      card.removeEventListener("pointerenter", onEnter);
      card.removeEventListener("pointerleave", onLeave);
      card.removeEventListener("focusin", onFocus);
      card.removeEventListener("focusout", onBlur);
      motion.removeEventListener("change", onMotionChange);
      cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <canvas
      aria-hidden="true"
      className="pricing-pixels pointer-events-none absolute hidden lg:block top-0 right-0 h-48 w-[min(100%,16rem)]"
      ref={ref}
    />
  );
}
