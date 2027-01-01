import { useId, useRef } from "react";
import type { RefObject } from "react";

import { useTransferPreviewMotion } from "./transfer-preview-motion";

function TransferFilament() {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible text-primary"
      fill="none"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="0.44" stopColor="currentColor" stopOpacity="0.85" />
          <stop offset="0.56" stopColor="currentColor" className="text-hero-accent" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {["share", "receive"].map((destination) => (
        <g key={destination} data-transfer-line={destination} className="stroke-primary/25">
          <path id={`${id}-${destination}`} pathLength={1} />
          <use
            href={`#${id}-${destination}`}
            stroke={`url(#${id})`}
            strokeDasharray="1"
            strokeDashoffset="1"
            className="drop-shadow-[0_0_4px_var(--primary)]"
          />
        </g>
      ))}
    </svg>
  );
}

export function TransferFileJourney({ stepsRef }: { stepsRef: RefObject<HTMLDivElement | null> }) {
  const fileRef = useRef<HTMLDivElement>(null);
  useTransferPreviewMotion(stepsRef, fileRef);

  return (
    <>
      <TransferFilament />
      <TravelingFile fileRef={fileRef} />
    </>
  );
}

function TravelingFile({ fileRef }: { fileRef: RefObject<HTMLDivElement | null> }) {
  return (
    <div
      ref={fileRef}
      aria-hidden="true"
      data-transfer-file=""
      className="pointer-events-none absolute top-0 left-0 z-10 size-0 origin-top-left opacity-0 motion-reduce:hidden"
    >
      <div className="absolute top-0 left-0 -translate-1/2 drop-shadow-[0_4px_9px_#47258060]">
        <div className="relative flex h-9 w-7 items-end justify-center rounded-sm bg-[#f2e8ff] pb-1.5 text-[0.5rem] leading-none font-bold text-[#5b3296] [clip-path:polygon(0_0,66%_0,100%_26%,100%_100%,0_100%)] sm:h-11 sm:w-9 sm:pb-2 sm:text-[0.625rem]">
          <span className="absolute top-0 right-0 h-[26%] w-[34%] rounded-bl-[3px] bg-[#c4acf3]" />
          PDF
        </div>
      </div>
    </div>
  );
}
