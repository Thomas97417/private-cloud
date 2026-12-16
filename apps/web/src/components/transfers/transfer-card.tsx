import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function TransferCard({
  children,
  folder = false,
}: {
  children: ReactNode;
  folder?: boolean;
}) {
  return (
    <Card
      className={cn(
        "gap-0 rounded-[1.65rem] border-0 py-0 sm:py-0",
        folder
          ? "bg-transparent drop-shadow-xl drop-shadow-black/25"
          : "shadow-xl shadow-black/20 ring-1 ring-hero-accent/20",
      )}
    >
      {children}
    </Card>
  );
}

export const transferPanelClass =
  "flex min-h-[var(--panel-height,19rem)] min-w-0 flex-col justify-center bg-linear-to-b from-accent to-transparent to-65% sm:min-h-[var(--panel-height,17rem)] inert:hidden";
