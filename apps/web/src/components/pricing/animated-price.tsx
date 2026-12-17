import { useEffect, useEffectEvent, useState } from "react";

const durationMs = 500;
export const euro = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

export function AnimatedPrice({ value }: { value: number }) {
  const [displayed, setDisplayed] = useState(value);
  const getDisplayed = useEffectEvent(() => displayed);

  useEffect(() => {
    const from = getDisplayed();
    if (from === value) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayed(value);
      return;
    }

    const start = performance.now();
    let frame = requestAnimationFrame(tick);

    function tick(now: number) {
      const progress = Math.max(0, now - start) / durationMs;
      if (progress >= 1) {
        setDisplayed(value);
        return;
      }

      setDisplayed(value + (from - value) * (1 - progress) ** 2);
      frame = requestAnimationFrame(tick);
    }

    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      <span className="sr-only select-none">{euro.format(value)}</span>
      <span aria-hidden="true">{euro.format(displayed)}</span>
    </>
  );
}
