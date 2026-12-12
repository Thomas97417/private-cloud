import { useLayoutEffect, useRef } from "react";

export function PageScrollbar() {
  const scrollbarRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const scrollbar = scrollbarRef.current;
    const page = document.scrollingElement;
    if (!scrollbar || !page) return;

    let hideTimer: number | undefined;

    const syncPosition = () => {
      scrollbar.valueAsNumber = page.scrollTop;
    };

    const handleScroll = () => {
      syncPosition();
      scrollbar.toggleAttribute("data-scrolling", true);
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        scrollbar.removeAttribute("data-scrolling");
      }, 500);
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
    window.addEventListener("scroll", handleScroll, { passive: true });
    syncSize();

    return () => {
      window.clearTimeout(hideTimer);
      observer.disconnect();
      window.removeEventListener("resize", syncSize);
      window.removeEventListener("scroll", handleScroll);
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
