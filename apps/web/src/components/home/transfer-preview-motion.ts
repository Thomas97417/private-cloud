import { useEffect } from "react";
import type { RefObject } from "react";

import {
  center,
  clampProgress,
  connectStops,
  ease,
  findStop,
  uploadPosition,
} from "./transfer-journey-path";

const flightDurations = [650, 1140, 1080] as const;
const sharePause = 280;
const viewportInset = 22;

export function useTransferPreviewMotion(
  stepsRef: RefObject<HTMLDivElement | null>,
  fileRef: RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    const steps = stepsRef.current;
    const file = fileRef.current;
    if (!steps || !file) return;

    const phone = steps.querySelector("[data-transfer-source]");
    const send = findStop(steps, "send");
    const share = findStop(steps, "share");
    const receive = findStop(steps, "receive");
    const downloadPanel = receive?.preview.querySelector(".receive-preview-panel");
    if (!phone || !send || !share || !receive || !downloadPanel) return;

    const toShare = connectStops(steps, send, share);
    const toReceive = connectStops(steps, share, receive);
    if (!toShare || !toReceive) return;

    const stops = [send, share, receive];
    const lines = [null, toShare, toReceive];
    const markers = [phone, ...stops.map(({ target }) => target)];
    const header = document.querySelector<HTMLElement>(".site-header");
    const viewport = window.visualViewport;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

    let frame = 0;
    let pause = 0;
    let completed = 0;
    let flight: { index: number; startedAt: number } | null = null;

    const reset = () => {
      completed = 0;
      flight = null;
      file.style.opacity = "0";
      window.clearTimeout(pause);
      pause = 0;
      for (const { preview } of stops) preview.dataset.transferStatus = "waiting";
      for (const line of lines) line?.illuminate(0);
    };

    const arrive = (count: number) => {
      for (let i = completed; i < count; i++) {
        stops[i].preview.dataset.transferStatus = "arrived";
        lines[i]?.illuminate(1);
      }
      completed = count;
    };

    const render = (now: number) => {
      frame = 0;
      if (preference.matches) return;

      const bounds = steps.getBoundingClientRect();
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight);
      if (bounds.top >= viewportBottom) {
        if (completed > 0 || flight) reset();
        return;
      }

      if (flight) {
        const { index, startedAt } = flight;
        const progress = clampProgress((now - startedAt) / flightDurations[index]);
        if (progress === 1) {
          arrive(index + 1);
          flight = null;
          file.style.opacity = "0";
          if (index === 1) {
            pause = window.setTimeout(() => {
              pause = 0;
              schedule();
            }, sharePause);
          } else {
            schedule();
          }
          return;
        }

        const movement = ease(progress);
        const line = lines[index];
        const position = line
          ? line.position(movement)
          : uploadPosition(center(phone), center(send.target), movement, bounds);
        line?.illuminate(movement);
        const lift = Math.sin(Math.PI * progress);
        file.style.opacity = String(Math.min(1, progress * 10, (1 - progress) * 10));
        file.style.transform = `translate3d(${position.x}px, ${position.y}px, 0) rotate(${(progress * 24 - 12) * lift}deg) scale(${0.72 + lift * 0.28})`;
        schedule();
        return;
      }

      if (completed === stops.length || pause) return;

      const top = Math.max(viewportTop, header?.getBoundingClientRect().bottom ?? 0) + viewportInset;
      const bottom = viewportBottom - viewportInset;
      const left = viewport?.offsetLeft ?? 0;
      const right = left + (viewport?.width ?? window.innerWidth);
      const points = markers.map(center);

      // Keep the trail lit if a fast scroll skipped a destination.
      while (completed < stops.length && points[completed + 1].y < top) arrive(completed + 1);
      if (completed === stops.length) return;

      const from = points[completed];
      const to = points[completed + 1];
      if (from.x < left || from.x > right || to.x < left || to.x > right || to.y > bottom) return;
      if (stops[completed] === receive && downloadPanel.getBoundingClientRect().bottom > viewportBottom - 8) {
        return;
      }

      flight = { index: completed, startedAt: now };
      schedule();
    };

    function schedule() {
      if (!frame && !preference.matches) frame = requestAnimationFrame(render);
    }

    function updatePreference() {
      reset();
      if (preference.matches) arrive(stops.length);
      else schedule();
    }

    const dimensions = new ResizeObserver(() => {
      const bounds = steps.getBoundingClientRect();
      for (const line of lines) line?.measure(bounds);
      schedule();
    });
    dimensions.observe(steps);
    for (const { row, preview, target } of stops) {
      dimensions.observe(row);
      dimensions.observe(preview);
      dimensions.observe(target);
    }
    if (header) dimensions.observe(header);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    viewport?.addEventListener("resize", schedule);
    viewport?.addEventListener("scroll", schedule);
    preference.addEventListener("change", updatePreference);
    updatePreference();

    return () => {
      dimensions.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      viewport?.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
      preference.removeEventListener("change", updatePreference);
      cancelAnimationFrame(frame);
      reset();
      for (const { preview } of stops) delete preview.dataset.transferStatus;
    };
  }, [stepsRef, fileRef]);
}
