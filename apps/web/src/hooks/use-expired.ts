import { useEffect, useState } from "react";

export function useExpired(deadline?: number) {
  const [lastExpired, setLastExpired] = useState<number>();

  useEffect(() => {
    if (deadline === undefined) return;
    const timer = window.setTimeout(
      () => setLastExpired(deadline),
      Math.max(0, deadline - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [deadline]);

  return deadline !== undefined && lastExpired === deadline;
}
