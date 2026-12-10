import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";
import { createLightfallRenderer } from "./lightfall-renderer";

export function Lightfall({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer = createLightfallRenderer(canvas);
    if (!renderer) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const bounds = canvas.getBoundingClientRect();
    let visible = bounds.bottom > 0 && bounds.top < window.innerHeight;
    let frame = 0;
    let last = 0;
    let seconds = 0;

    function requestDraw() {
      if (!frame && visible && !document.hidden && renderer) {
        frame = window.requestAnimationFrame(render);
      }
    }

    function render(now: number) {
      frame = 0;
      if (!visible || document.hidden || !renderer) return;

      // The ambient effect needs fewer updates than the scroll-linked trail.
      if (motion.matches || !last || now - last >= 31) {
        if (last && !motion.matches) seconds += Math.min(60, now - last) / 1000;
        renderer.draw(seconds);
        last = now;
      }
      if (!motion.matches) requestDraw();
    }

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      const scale = Math.min(window.devicePixelRatio || 1, 2.5, Math.sqrt(5_200_000 / (width * height)));
      const pixelWidth = Math.round(width * scale);
      const pixelHeight = Math.round(height * scale);
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      last = 0;
      requestDraw();
    };

    const wake = () => {
      last = 0;
      requestDraw();
    };
    const loseContext = (event: Event) => event.preventDefault();
    const restoreContext = () => {
      renderer = createLightfallRenderer(canvas);
      wake();
    };

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    const dimensions = new ResizeObserver(resize);

    visibility.observe(canvas);
    dimensions.observe(canvas);
    document.addEventListener("visibilitychange", wake);
    motion.addEventListener("change", wake);
    canvas.addEventListener("webglcontextlost", loseContext);
    canvas.addEventListener("webglcontextrestored", restoreContext);
    resize();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      visibility.disconnect();
      dimensions.disconnect();
      document.removeEventListener("visibilitychange", wake);
      motion.removeEventListener("change", wake);
      canvas.removeEventListener("webglcontextlost", loseContext);
      canvas.removeEventListener("webglcontextrestored", restoreContext);
      renderer?.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={cn("pointer-events-none", className)} />;
}
