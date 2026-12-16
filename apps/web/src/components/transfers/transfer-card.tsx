import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

export function TransferCard({ children }: { children: ReactNode }) {
  return (
    <Card className="gap-0 rounded-[1.65rem] border-0 py-0 shadow-xl shadow-black/20 ring-1 ring-hero-accent/20 sm:py-0">
      {children}
    </Card>
  );
}

export const transferPanelClass =
  "flex min-h-[var(--panel-height,19rem)] min-w-0 flex-col justify-center bg-linear-to-b from-accent to-transparent to-65% sm:min-h-[var(--panel-height,17rem)] inert:hidden";
