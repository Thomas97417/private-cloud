import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function SendTransferGrid({
  children,
  activeTransfers,
}: {
  children: ReactNode;
  activeTransfers: ReactNode;
}) {
  return (
    <div
      className={cn(
        "mx-auto grid max-w-xl items-start gap-5 sm:gap-6 lg:max-w-[65rem] lg:gap-0",
        "lg:grid-cols-[minmax(0,1fr)_var(--container-xl)_minmax(0,1fr)] lg:has-[>aside]:grid-cols-[minmax(0,0fr)_var(--container-xl)_minmax(0,1fr)]",
        "lg:[&>aside]:col-start-3 lg:[&>aside]:ms-8 motion-safe:lg:transition-[grid-template-columns] motion-safe:lg:duration-300",
        "[&_[data-slot=attachment-media][data-variant=image]]:rounded-[0.375rem]",
      )}
    >
      <div className="min-w-0 lg:col-start-2">{children}</div>
      {activeTransfers}
    </div>
  );
}
