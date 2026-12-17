import { cn } from "@/lib/utils";

import { Lightfall } from "./home/lightfall/lightfall";

export function HeroBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#241a34,transparent_64%)]" />
      <Lightfall className="absolute inset-0 size-full" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#0f0d14dc_5%,#0f0d148c_35%,transparent_73%)] max-sm:scale-x-150" />
      <div className="absolute inset-x-0 top-0 h-36 bg-linear-to-b from-hero/60 to-transparent" />
    </div>
  );
}
