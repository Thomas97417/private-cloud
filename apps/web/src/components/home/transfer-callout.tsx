import { Link } from "@tanstack/react-router";
import { ArrowUpRight, FileCheck2 } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./transfer-callout.css";

export function TransferCallout() {
  return (
    <section
      aria-labelledby="transfer-callout-title"
      className="relative grid items-center rounded-[1.55rem] bg-[#271a3c] text-white md:grid-cols-[0.97fr_1.03fr]"
    >
      <div className="relative z-20 p-7 sm:p-9 lg:p-12">
        <h2
          id="transfer-callout-title"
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
      data-transfer-anchor="finish"
      className="relative grid place-items-center px-6 pb-6 sm:px-8 sm:pb-8 md:self-stretch md:p-8 lg:py-9"
    >
      <div className="absolute inset-0 rounded-b-[1.55rem] bg-[radial-gradient(ellipse_closest-side_at_53%_49%,#7449aa,transparent)] md:rounded-bl-none md:rounded-r-[1.55rem]" />
      <div className="relative w-full max-w-[31rem]">
        <img
          src="/images/transfer-macbook.webp"
          alt=""
          width={1060}
          height={734}
          loading="lazy"
          decoding="async"
          className="h-auto w-full drop-shadow-[0_16px_17px_#0c051a9c]"
        />
        <span
          data-transfer-destination=""
          className="absolute top-[40%] left-1/2 z-20 size-[clamp(2.65rem,5.6vw,4.35rem)] -translate-1/2 rotate-8"
        >
          <span className="transfer-received relative grid size-full place-items-center rounded-[0.95rem] border border-white/65 bg-[#eedfff] text-[#57348b] shadow-xl shadow-[#190a2b]/50">
            <FileCheck2 className="size-[49%]" strokeWidth={1.55} />
          </span>
        </span>
      </div>
    </div>
  );
}
