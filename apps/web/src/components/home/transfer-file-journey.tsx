import { useRef } from "react";
import type { RefObject } from "react";

import { useTransferPreviewMotion } from "./transfer-preview-motion";

export function TransferFileJourney({ stepsRef }: { stepsRef: RefObject<HTMLDivElement | null> }) {
  const fileRef = useRef<HTMLDivElement>(null);
  useTransferPreviewMotion(stepsRef, fileRef);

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
