import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { createCanvasRibbon } from "./draw-ribbon";
import { createRibbonMesh } from "./ribbon-mesh";
import { createRibbonPath, distanceAtHeight, ribbonAnchors } from "./ribbon-path";
import { createWebGlRibbon } from "./webgl-ribbon";

export function StoryRibbon({ storyRef }: { storyRef: RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const story = storyRef.current;
    if (!canvas || !story) return;

    const [hero, send, share, receive, finish] = ribbonAnchors.map((name) =>
      story.querySelector<HTMLElement>(`[data-ribbon-anchor="${name}"]`),
    );
    const origin = hero?.querySelector("[data-ribbon-origin]");
    const destination = finish?.querySelector("[data-ribbon-destination]");
    if (!hero || !send || !share || !receive || !finish || !origin || !destination) return;

    let renderer = createWebGlRibbon(canvas) ?? createCanvasRibbon(canvas);
    if (!renderer) return;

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
    let lastScroll = 0;
    let lastReducedMotion = false;
    let path: ReturnType<typeof createRibbonPath> = [];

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
      const ratio = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(2_400_000 / (width * height)));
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
      path = createRibbonPath({
        hero: bounds(hero),
        send: bounds(send),
        share: bounds(share),
        receive: bounds(receive),
        finish: bounds(finish),
      }, center(origin), center(destination), width);
    };

    const render = (time: number) => {
      frame = null;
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
      const elapsed = Math.min(34, time - lastTime);
      const close = Math.abs(target - revealed) < 0.35;
      const previous = revealed;
      if (reducedMotion || layoutChanged || close || Math.abs(scroll - lastScroll) > viewportHeight * 0.75) {
        revealed = target;
      } else {
        revealed += (target - revealed) * (1 - Math.exp(-elapsed / 46));
      }

      lastTime = time;
      lastScroll = scroll;
      if (renderer && (layoutChanged || sliceChanged || revealed !== previous || reducedMotion !== lastReducedMotion)) {
        const mesh = createRibbonMesh(path, { width, height, sliceTop, distance: revealed, reducedMotion });
        renderer.draw(mesh, width, height);
        destination.toggleAttribute("data-ribbon-arrived", revealed >= path[path.length - 1].distance);
      }
      lastReducedMotion = reducedMotion;
      if (revealed !== target) requestRender();
    };

    function requestRender() {
      frame ??= window.requestAnimationFrame(render);
    }

    function requestLayout() {
      needsLayout = true;
      requestRender();
    }

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      renderer = null;
      destination.removeAttribute("data-ribbon-arrived");
    };
    const restoreContext = () => {
      renderer = createWebGlRibbon(canvas);
      requestLayout();
    };

    const resizeObserver = typeof ResizeObserver === "function"
      ? new ResizeObserver(requestLayout)
      : undefined;
    for (const element of [story, hero, send, share, receive, finish]) {
      resizeObserver?.observe(element);
    }
    window.addEventListener("scroll", requestRender, { passive: true });
    window.addEventListener("resize", requestLayout);
    preference.addEventListener("change", requestRender);
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", restoreContext);
    requestLayout();

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", requestRender);
      window.removeEventListener("resize", requestLayout);
      preference.removeEventListener("change", requestRender);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", restoreContext);
      if (frame !== null) window.cancelAnimationFrame(frame);
      destination.removeAttribute("data-ribbon-arrived");
      renderer?.dispose?.();
    };
  }, [storyRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0 w-full"
    />
  );
}
