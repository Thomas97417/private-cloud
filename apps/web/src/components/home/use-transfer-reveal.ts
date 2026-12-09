import { useEffect, useRef, useState } from "react";

type TransferReveal = "waiting" | number[];

export function useTransferReveal() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [reveal, setReveal] = useState<TransferReveal>();

  useEffect(() => {
    const track = trackRef.current;
    if (
      !track ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    // Leave room beneath the ribbon so the sequence starts within view.
    const inset = Math.min(200, Math.round(window.innerHeight / 4));
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;

        const trackBounds = track.getBoundingClientRect();
        const positions = Array.from(
          track.querySelectorAll("[data-transfer-marker]"),
          (marker) => {
            const bounds = marker.getBoundingClientRect();
            const center = bounds.left + bounds.width / 2;
            return (center - trackBounds.left) / trackBounds.width;
          },
        );

        setReveal(positions);
        observer.disconnect();
      },
      { rootMargin: `0px 0px -${inset}px 0px` },
    );

    setReveal("waiting");
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  return { trackRef, reveal };
}
