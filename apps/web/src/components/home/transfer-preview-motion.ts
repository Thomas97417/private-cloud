import { useEffect } from "react";
import type { RefObject } from "react";

const visibleRatio = 0.45;

function measureUploadFlight(preview: HTMLElement) {
  const source = preview.querySelector("[data-upload-source]")?.getBoundingClientRect();
  const target = preview.querySelector("[data-upload-target]")?.getBoundingClientRect();
  if (!source || !target) return;

  const panel = preview.getBoundingClientRect();
  const x = source.left + source.width / 2;
  const y = source.top + source.height / 2;
  preview.style.setProperty("--upload-x", `${x - panel.left}px`);
  preview.style.setProperty("--upload-y", `${y - panel.top}px`);
  preview.style.setProperty("--upload-dx", `${target.left + target.width / 2 - x}px`);
  preview.style.setProperty("--upload-dy", `${target.top + target.height / 2 - y}px`);
}

export function useTransferPreviewMotion(listRef: RefObject<HTMLOListElement | null>) {
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof IntersectionObserver !== "function") return;
    const previews = list.querySelectorAll<HTMLElement>("[data-transfer-preview]");

    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        const preview = target as HTMLElement;
        if (!isIntersecting) {
          preview.dataset.transferMotion = "ready";
        } else if (intersectionRatio >= visibleRatio && preview.dataset.transferMotion !== "playing") {
          if (preview.dataset.transferPreview === "send") measureUploadFlight(preview);
          preview.dataset.transferMotion = "playing";
        }
      }
    }, { threshold: [0, visibleRatio], rootMargin: "-64px 0px -24px" });

    for (const preview of previews) {
      preview.dataset.transferMotion = "ready";
      observer.observe(preview);
    }

    return () => {
      observer.disconnect();
      for (const preview of previews) delete preview.dataset.transferMotion;
    };
  }, [listRef]);
}
