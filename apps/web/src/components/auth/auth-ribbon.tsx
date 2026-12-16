import { useEffect, useRef } from "react";

import { createFullscreenShader } from "@/lib/fullscreen-shader";
import { ribbonShader } from "./ribbon-shader";

type Pose = [inclination: number, wave: number, twist: number, warmth: number];

const poses: Record<string, Pose> = {
  "/sign-in": [0.51, -2.35, 0.72, 0.4],
  "/sign-up": [0.18, 0.64, 2.45, 0.79],
  "/forgot-password": [-0.21, 1.8, -0.9, 0],
  "/reset-password": [0.18, 2.7, 1.45, 0.24],
  "/verify-email": [-0.14, -0.82, -1.8, 0.57],
};

function createRibbon(canvas: HTMLCanvasElement) {
  const shader = createFullscreenShader(canvas, ribbonShader);
  canvas.toggleAttribute("data-fallback", !shader);
  if (!shader) return null;

  const { gl, uniform } = shader;
  const pose = uniform("uPose");
  const sweep = uniform("uSweep");
  const ripple = uniform("uRipple");

  return {
    draw(values: Pose, progress: number, seconds: number) {
      gl.uniform4fv(pose, values);
      gl.uniform1f(sweep, progress);
      gl.uniform2f(ripple, Math.sin(seconds * 0.72), Math.sin(seconds * 0.53));
      shader.draw();
    },
    dispose: shader.dispose,
  };
}

export function AuthRibbon({ page }: { page: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createRibbon>>(null);
  const pose = useRef<Pose | null>(null);
  const sweep = useRef(0);
  const seconds = useRef(0);
  const wake = useRef<(() => void) | null>(null);
  const target = poses[page] ?? poses["/sign-in"];

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) {
        renderer.current?.dispose();
        renderer.current = null;
        return;
      }

      renderer.current ??= createRibbon(canvas);
      if (!renderer.current) return;

      const scale = Math.min(window.devicePixelRatio, 2, Math.sqrt(2_500_000 / (width * height)));
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      wake.current?.();
    };

    const lose = (event: Event) => {
      event.preventDefault();
      renderer.current = null;
      canvas.toggleAttribute("data-fallback", true);
    };

    const dimensions = new ResizeObserver(resize);
    dimensions.observe(canvas);
    canvas.addEventListener("webglcontextlost", lose);
    canvas.addEventListener("webglcontextrestored", resize);
    resize();

    return () => {
      dimensions.disconnect();
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", resize);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = performance.now();
    const [tilt, wave, twist, warmth] = pose.current ?? [
      target[0],
      target[1] - 0.35,
      target[2] - 0.45,
      target[3],
    ];
    // Keep an unfinished highlight in flight on rapid navigation.
    const startSweep = sweep.current === 1 ? 0 : sweep.current;
    const delta = target[1] - wave;
    const arc = Math.atan2(Math.sin(delta), Math.cos(delta));
    let frame = 0;
    let last = 0;
    let settled = false;

    function updatePose(now: number) {
      const elapsed = Math.max(0, now - start);
      const t = motion.matches || !renderer.current ? 1 : Math.min(1, elapsed / 1200);
      settled = t === 1;
      // The trailing folds turn slightly later than the main curve.
      const rise = 1 - (1 - t) ** 4 * (1 + 4 * t);
      const roll = 1 - (1 - t) ** 3 * (1 + 3 * t);
      pose.current = t === 1
        ? target
        : [
            tilt + (target[0] - tilt) * rise,
            wave + arc * rise,
            twist + (target[2] - twist) * roll,
            warmth + (target[3] - warmth) * rise,
          ];
      sweep.current = startSweep + (1 - startSweep) * t;
    }

    function render(now: number) {
      if (document.hidden) return;
      if (renderer.current && !motion.matches) frame = requestAnimationFrame(render);

      // Only the page transition needs the full refresh rate.
      if (settled && last && now - last < 31) return;
      if (motion.matches) seconds.current = 0;
      else if (last) seconds.current += Math.min(60, Math.max(0, now - last)) / 1000;
      last = now;

      if (!settled) updatePose(now);
      if (pose.current) renderer.current?.draw(pose.current, sweep.current, seconds.current);
    }

    function resume() {
      cancelAnimationFrame(frame);
      last = 0;
      render(performance.now());
    }

    wake.current = resume;
    motion.addEventListener("change", resume);
    document.addEventListener("visibilitychange", resume);
    render(start);
    return () => {
      cancelAnimationFrame(frame);
      wake.current = null;
      motion.removeEventListener("change", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [target]);

  return (
    <div aria-hidden="true" className="auth-artwork absolute inset-0 -z-10" data-page={page}>
      <canvas ref={ref} className="size-full" />
    </div>
  );
}
