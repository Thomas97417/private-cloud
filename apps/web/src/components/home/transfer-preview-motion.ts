import { useEffect } from "react";
import type { RefObject } from "react";

import { center, clampProgress, journeyPosition, scrollProgress, uploadPosition } from "./transfer-journey-path";

const uploadDuration = 710;

function findStop(steps: HTMLElement, name: string) {
  const preview = steps.querySelector<HTMLElement>(`[data-transfer-preview="${name}"]`);
  const target = preview?.querySelector("[data-transfer-target]");
  const row = preview?.closest("li");
  if (!preview || !target || !row) return null;

  return {
    preview,
    row,
    measure: () => ({
      ...center(target),
      preview: preview.getBoundingClientRect(),
      row: row.getBoundingClientRect(),
    }),
  };
}

function showArrival(preview: HTMLElement, progress: number) {
  const status = progress >= 1 ? "arrived" : "waiting";
  if (preview.dataset.transferStatus !== status) preview.dataset.transferStatus = status;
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
    if (!phone || !send || !share || !receive) return;

    const stops = [send, share, receive];
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let uploadStartedAt: number | null = null;

    const clearMotion = () => {
      file.style.opacity = "0";
      uploadStartedAt = null;
      for (const { preview } of stops) delete preview.dataset.transferStatus;
    };

    const render = (now: number) => {
      frame = 0;
      if (preference.matches) {
        clearMotion();
        return;
      }

      const bounds = steps.getBoundingClientRect();
      const viewport = window.innerHeight;
      const source = center(phone);
      const start = send.measure();
      const middle = share.measure();
      const end = receive.measure();
      const shareProgress = scrollProgress(start, middle, viewport);
      const receiveProgress = scrollProgress(middle, end, viewport);

      if (source.y > viewport) uploadStartedAt = null;
      if (source.y < viewport * 0.82) uploadStartedAt ??= now;
      const uploadProgress = source.y < 0 || shareProgress >= 1
        ? 1
        : clampProgress((now - (uploadStartedAt ?? now)) / uploadDuration);

      showArrival(send.preview, uploadProgress);
      showArrival(share.preview, shareProgress);
      showArrival(receive.preview, receiveProgress);

      let progress: number;
      let position: { x: number; y: number };
      if (uploadProgress < 1) {
        progress = uploadProgress;
        position = uploadPosition(source, start, progress);
        if (uploadStartedAt !== null) schedule();
      } else if (shareProgress < 1) {
        progress = shareProgress;
        position = journeyPosition(start, middle, progress, bounds.right);
      } else {
        progress = receiveProgress;
        position = journeyPosition(middle, end, progress, bounds.right);
      }

      const lift = Math.sin(Math.PI * progress);
      file.style.opacity = String(Math.min(1, progress * 10, (1 - progress) * 10));
      file.style.transform = `translate3d(${position.x - bounds.left}px, ${position.y - bounds.top}px, 0) rotate(${(progress * 24 - 12) * lift}deg) scale(${0.72 + lift * 0.28})`;
    };

    function schedule() {
      if (!frame) frame = requestAnimationFrame(render);
    }

    const dimensions = new ResizeObserver(schedule);
    dimensions.observe(steps);
    for (const { row } of stops) dimensions.observe(row);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    preference.addEventListener("change", schedule);
    schedule();

    return () => {
      dimensions.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      preference.removeEventListener("change", schedule);
      cancelAnimationFrame(frame);
      clearMotion();
    };
  }, [stepsRef, fileRef]);
}
