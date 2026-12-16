import { useEffect } from "react";
import type { RefObject } from "react";

import { center, clampProgress, journeyPosition, uploadPosition } from "./transfer-journey-path";

const flightDurations = [650, 1140, 1080] as const;
const sharePause = 280;
const viewportInset = 22;

function findStop(steps: HTMLElement, name: string) {
  const preview = steps.querySelector<HTMLElement>(`[data-transfer-preview="${name}"]`);
  const target = preview?.querySelector("[data-transfer-target]");
  const row = preview?.closest("li");
  if (!preview || !target || !row) return null;

  return {
    preview,
    target,
    row,
    measure: () => ({
      ...center(target),
      preview: preview.getBoundingClientRect(),
      row: row.getBoundingClientRect(),
    }),
  };
}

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

    const stops = [send, share, receive];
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
    };

    const arrive = (count: number) => {
      for (const { preview } of stops.slice(completed, count)) {
        preview.dataset.transferStatus = "arrived";
      }
      completed = count;
    };

    const render = (now: number) => {
      frame = 0;
      if (preference.matches) return;

      const bounds = steps.getBoundingClientRect();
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

        const target = stops[index].measure();
        const position = index === 0
          ? uploadPosition(center(phone), target, progress)
          : journeyPosition(stops[index - 1].measure(), target, progress, bounds.right);
        const lift = Math.sin(Math.PI * progress);
        file.style.opacity = String(Math.min(1, progress * 10, (1 - progress) * 10));
        file.style.transform = `translate3d(${position.x - bounds.left}px, ${position.y - bounds.top}px, 0) rotate(${(progress * 24 - 12) * lift}deg) scale(${0.72 + lift * 0.28})`;
        schedule();
        return;
      }

      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight);
      if (bounds.top >= viewportBottom) {
        if (completed > 0) reset();
        return;
      }
      if (completed === stops.length || pause) return;

      const top = Math.max(viewportTop, header?.getBoundingClientRect().bottom ?? 0) + viewportInset;
      const bottom = viewportBottom - viewportInset;
      const left = viewport?.offsetLeft ?? 0;
      const right = left + (viewport?.width ?? window.innerWidth);
      const points = markers.map(center);
      const downloadBottom = downloadPanel.getBoundingClientRect().bottom;

      // Start at the pair in view if the visitor scrolled past an earlier flight.
      const next = stops.findIndex((stop, index) => {
        if (index < completed) return false;
        const from = points[index];
        const to = points[index + 1];
        if (from.x < left || from.x > right || to.x < left || to.x > right) return false;
        if (to.y < top || to.y > bottom) return false;
        if (stop === receive && downloadBottom > viewportBottom - 8) return false;

        // On short screens the source may have left the viewport before the destination fits.
        const end = stop === receive ? downloadBottom : to.y;
        return from.y >= top || end - from.y >= bottom - top;
      });
      if (next < 0) return;

      arrive(next);
      flight = { index: next, startedAt: now };
      schedule();
    };

    function schedule() {
      if (!frame && !preference.matches) frame = requestAnimationFrame(render);
    }

    function updatePreference() {
      reset();
      schedule();
    }

    const dimensions = new ResizeObserver(schedule);
    dimensions.observe(steps);
    for (const { row } of stops) dimensions.observe(row);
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
