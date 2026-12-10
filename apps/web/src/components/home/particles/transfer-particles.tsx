import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { createParticleRenderer } from "./particle-renderer";
import { createTransferPath, distanceAtHeight, transferAnchors } from "./transfer-path";

export function TransferParticles({ storyRef }: { storyRef: RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const story = storyRef.current;
    if (!canvas || !story) return;

    const [send, share, receive, finish] = transferAnchors.map((name) =>
      story.querySelector<HTMLElement>(`[data-transfer-anchor="${name}"]`),
    );
    const origin = send?.querySelector("[data-transfer-origin]");
    const destination = finish?.querySelector("[data-transfer-destination]");
    if (!send || !share || !receive || !finish || !origin || !destination) return;

    const draw = createParticleRenderer(canvas);
    if (!draw) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame: number | null = null;
    let needsLayout = true;
    let sceneTop = 0;
    let sceneHeight = 0;
    let viewportHeight = 0;
    let overscan = 0;
    let width = 0;
    let height = 0;
    let sliceTop = -1;
    let revealed = 0;
    let lastTime = 0;
    let seconds = 0;
    let lastScroll = 0;
    let lastReducedMotion = false;
    let arrived = false;
    let path: ReturnType<typeof createTransferPath> = [];

    const measure = (scroll: number) => {
      const scene = story.getBoundingClientRect();
      width = Math.round(scene.width);
      sceneHeight = scene.height;
      sceneTop = scene.top + scroll;
      viewportHeight = window.innerHeight;
      overscan = Math.max(1, Math.round(viewportHeight * 0.25));
      height = Math.round(Math.min(sceneHeight, viewportHeight + overscan * 2));
      if (!width || !height) return;

      canvas.style.height = `${height}px`;
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3_200_000 / (width * height)));
      const pixelWidth = Math.round(width * ratio);
      const pixelHeight = Math.round(height * ratio);
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

      const bounds = (element: Element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        return { left: left - scene.left, top: top - scene.top, width, height };
      };
      const center = (element: Element) => {
        const { left, top, width, height } = bounds(element);
        return { x: left + width / 2, y: top + height / 2 };
      };
      path = createTransferPath({
        send: bounds(send),
        share: bounds(share),
        receive: bounds(receive),
        finish: bounds(finish),
      }, center(origin), center(destination), width);
    };

    const render = (time: number) => {
      frame = null;
      if (document.hidden) return;
      const scroll = window.scrollY;
      const layoutChanged = needsLayout;
      if (layoutChanged) {
        needsLayout = false;
        measure(scroll);
      }
      if (!width || !height || !path.length) return;

      const top = scroll - sceneTop;
      // The canvas scrolls with the devices. Move its painted slice in steps,
      // with enough space outside the viewport for asynchronous scrolling.
      const slice = Math.max(0, Math.floor((top - overscan / 2) / overscan) * overscan);
      const nextSliceTop = Math.min(slice, Math.max(0, sceneHeight - height));
      const sliceChanged = sliceTop !== nextSliceTop;
      if (sliceChanged) {
        sliceTop = nextSliceTop;
        canvas.style.transform = `translate3d(0, ${sliceTop}px, 0)`;
      }

      const reducedMotion = preference.matches;
      const target = distanceAtHeight(path, reducedMotion ? Infinity : top + viewportHeight * 0.88);
      const elapsed = lastTime ? Math.min(80, time - lastTime) : 16;
      const close = Math.abs(target - revealed) < 0.35;
      const previous = revealed;
      if (reducedMotion || layoutChanged || close || Math.abs(scroll - lastScroll) > viewportHeight * 0.75) {
        revealed = target;
      } else {
        revealed += (target - revealed) * (1 - Math.exp(-elapsed / 46));
      }

      const final = path[path.length - 1];
      const moving = !reducedMotion && revealed > 0 && top < final.y + 48 && top + viewportHeight > path[0].y - 48;
      const step = moving ? elapsed / 1000 : 0;
      seconds += step;
      lastTime = moving ? time : 0;
      lastScroll = scroll;
      if (moving || layoutChanged || sliceChanged || revealed !== previous || reducedMotion !== lastReducedMotion) {
        const reached = draw(path, {
          width,
          height,
          sliceTop,
          revealed,
          seconds: reducedMotion ? 0 : seconds,
          elapsed: step,
          dark: document.documentElement.classList.contains("dark"),
        });
        const nextArrived = revealed >= final.distance && (reducedMotion || arrived || reached);
        if (nextArrived !== arrived) {
          arrived = nextArrived;
          destination.toggleAttribute("data-transfer-arrived", arrived);
        }
      }
      lastReducedMotion = reducedMotion;
      if (moving || revealed !== target) requestRender();
    };

    function requestRender() {
      if (!document.hidden) frame ??= window.requestAnimationFrame(render);
    }

    function requestLayout() {
      needsLayout = true;
      requestRender();
    }

    const refresh = () => {
      lastTime = 0;
      requestRender();
    };

    const resizeObserver = typeof ResizeObserver === "function"
      ? new ResizeObserver(requestLayout)
      : undefined;
    for (const element of [story, send, share, receive, finish]) {
      resizeObserver?.observe(element);
    }
    window.addEventListener("scroll", requestRender, { passive: true });
    window.addEventListener("resize", requestLayout);
    preference.addEventListener("change", requestRender);
    document.addEventListener("visibilitychange", refresh);
    requestLayout();

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", requestRender);
      window.removeEventListener("resize", requestLayout);
      preference.removeEventListener("change", requestRender);
      document.removeEventListener("visibilitychange", refresh);
      if (frame !== null) window.cancelAnimationFrame(frame);
      destination.removeAttribute("data-transfer-arrived");
    };
  }, [storyRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-transfer-particles=""
      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0 w-full"
    />
  );
}
