import { useLayoutEffect, useRef } from "react";

export function PageScrollbar() {
  const scrollbarRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const scrollbar = scrollbarRef.current;
    const page = document.scrollingElement;
    if (!scrollbar || !page) return;

    const syncPosition = () => {
      scrollbar.valueAsNumber = page.scrollTop;
    };

    const syncSize = () => {
      const { clientHeight, scrollHeight } = page;
      const distance = scrollHeight - clientHeight;
      scrollbar.hidden = distance <= 0;
      scrollbar.max = String(Math.max(0, distance));
      scrollbar.style.setProperty(
        "--page-scrollbar-thumb-size",
        `${(clientHeight / scrollHeight) * 100}%`,
      );
      syncPosition();
    };

    const observer = new ResizeObserver(syncSize);
    observer.observe(document.body);
    window.addEventListener("resize", syncSize);
    window.addEventListener("scroll", syncPosition, { passive: true });
    syncSize();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncSize);
      window.removeEventListener("scroll", syncPosition);
    };
  }, []);

  return (
    <input
      ref={scrollbarRef}
      className="page-scrollbar"
      type="range"
      min={0}
      max={0}
      step="any"
      defaultValue={0}
      aria-label="Défilement de la page"
      aria-orientation="vertical"
      tabIndex={-1}
      hidden
      onInput={(event) => window.scrollTo({ top: event.currentTarget.valueAsNumber })}
    />
  );
}
