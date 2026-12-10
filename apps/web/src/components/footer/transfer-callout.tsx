import { Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpRight, FileText } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function TransferCallout() {
  return (
    <section
      aria-labelledby="footer-transfer-title"
      className="mt-6 grid overflow-hidden rounded-[1.55rem] bg-[#271a3c] text-white sm:mt-8 md:grid-cols-[1fr_0.95fr]"
    >
      <div className="p-6 sm:p-9 lg:p-12">
        <h2
          id="footer-transfer-title"
          className="text-[clamp(2rem,4.4vw,3.8rem)] leading-[0.98] font-semibold tracking-[-0.06em]"
        >
          Un fichier{" "}
          <em className="block font-serif text-[1.2em] leading-[0.95] font-normal tracking-[-0.035em] text-[#dac4ff]">
            à faire passer ?
          </em>
        </h2>
        <Link
          to="/upload"
          className={cn(
            buttonVariants({ size: "lg" }),
            "group mt-5 rounded-full bg-[#eedfff] pr-4 pl-5 text-[#271a3c] hover:bg-white focus-visible:border-white focus-visible:ring-white/40 sm:mt-7",
          )}
        >
          Envoyer des fichiers{" "}
          <ArrowUpRight
            aria-hidden="true"
            className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
          />
        </Link>
      </div>

      <TransferArtwork />
    </section>
  );
}

function TransferArtwork() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative isolate min-h-36 overflow-hidden border-t border-dashed border-white/20 select-none sm:min-h-44 md:border-t-0 md:border-l"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_64%_48%,#6e46a7,transparent_76%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle,#e5ceff_1px,transparent_1px)] bg-size-[16px_16px] opacity-25 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      <img
        src="/images/transfer-ribbon.webp"
        width={1600}
        height={534}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute top-1/2 left-1/2 w-[126%] max-w-none -translate-1/2 -rotate-10"
      />
      <span className="absolute top-[56%] left-[28%] grid size-14 -translate-1/2 -rotate-12 place-items-center rounded-[1.05rem] border border-white/55 bg-[#f0e2ff] text-[#57348b] shadow-xl shadow-[#1c102f]/50 sm:size-18 md:size-20">
        <FileText className="size-6 sm:size-8" strokeWidth={1.65} />
      </span>
      <span className="absolute top-[40%] left-[72%] grid size-14 -translate-1/2 rotate-12 place-items-center rounded-[1.05rem] border border-[#d9c5ff]/60 bg-[#573486] text-[#f4eaff] shadow-xl shadow-[#1c102f]/50 sm:size-18 md:size-20">
        <ArrowDownToLine className="size-6 sm:size-8" strokeWidth={1.65} />
      </span>
    </div>
  );
}
