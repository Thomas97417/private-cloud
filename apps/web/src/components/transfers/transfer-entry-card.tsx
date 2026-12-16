import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";

export function TransferEntryCard({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Card className="transfer-entry-card mx-auto min-h-92 w-full max-w-96 justify-center rounded-[1.65rem] bg-[radial-gradient(ellipse_at_50%_0%,var(--accent),transparent_78%)] text-center shadow-xl shadow-black/15 sm:min-h-88 sm:max-w-[43rem]">
      <CardContent className="space-y-5">
        <span
          aria-hidden="true"
          className="transfer-entry-icon mx-auto grid size-15 place-items-center rounded-[1.15rem] border border-primary/20 bg-card/85 text-primary shadow-lg shadow-primary/10 [&_svg]:size-7"
        >
          {icon}
        </span>
        {children}
      </CardContent>
    </Card>
  );
}
