import { FileCheck2, FileText } from "lucide-react";

import { transferExample } from "./transfer-example";
import "./transfer-receive-preview.css";

export function ReceivePreview() {
  return (
    <div className="relative w-[85%] max-w-[29.25rem]">
      <img
        src="/images/transfer-macbook.webp"
        alt=""
        width={1060}
        height={734}
        loading="lazy"
        decoding="async"
        className="h-auto w-full drop-shadow-[0_13px_16px_#1c102b55] dark:drop-shadow-[0_15px_18px_#0c051a9c]"
      />
      <div className="absolute inset-x-[12.5%] top-[6.5%] bottom-[29%] grid place-items-center overflow-hidden [container-type:inline-size]">
        <div className="relative z-20 w-[62%] rounded-[3cqw] border border-white/22 bg-linear-to-b from-[#2b1944e8] to-[#1d122ce8] px-[2.8cqw] py-[2.4cqw] text-[#faf5ff] shadow-[0_7px_20px_#12062270]">
          <div className="flex items-center gap-[2.4cqw]">
            <div
              data-transfer-destination=""
              className="relative grid size-[8.5cqw] shrink-0 place-items-center rounded-[2.1cqw] border border-white/12 bg-[#b889f6]/20 text-[#efdaff]"
            >
              <FileText className="receive-preview-pending size-[4.9cqw] [grid-area:1/1]" strokeWidth={1.55} />
              <FileCheck2 className="receive-preview-complete size-[4.9cqw] [grid-area:1/1]" strokeWidth={1.65} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[3.6cqw] leading-tight font-semibold">{transferExample.name}</p>
              <div className="mt-[1cqw] flex items-center gap-[1.1cqw] text-[2.65cqw] leading-none whitespace-nowrap text-[#cbbadf]">
                <span>{transferExample.size}</span>
                <span className="size-[0.55cqw] shrink-0 rounded-full bg-current opacity-65" />
                <div className="grid text-[#e6cdff]">
                  <span className="receive-preview-pending [grid-area:1/1]">Téléchargement…</span>
                  <span className="receive-preview-complete [grid-area:1/1]">Fichier reçu</span>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-[2cqw] h-[0.85cqw] overflow-hidden rounded-full bg-white/14">
            <div className="receive-preview-progress h-full origin-left rounded-full bg-linear-to-r from-[#9d73ec] to-[#e4caff]" />
          </div>
        </div>
      </div>
    </div>
  );
}
