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
      <div className="absolute inset-x-[12.5%] top-[7.5%] bottom-[29%] grid place-items-center overflow-hidden [container-type:inline-size]">
        <p className="absolute top-[4%] left-[5%] z-20 text-[3.1cqw] leading-none font-semibold tracking-tight text-[#f1e4ff]">
          Private Cloud
        </p>
        <div className="relative z-20 w-[80%] rounded-[4cqw] border border-white/18 bg-[#1d122fe8] px-[4cqw] py-[3.6cqw] text-[#faf5ff] shadow-[0_8px_24px_#12062265]">
          <div className="flex items-center gap-[3cqw]">
            <div
              data-transfer-destination=""
              className="relative grid size-[13cqw] shrink-0 place-items-center rounded-[3cqw] bg-[#ecdeff] text-[#553385]"
            >
              <FileText className="receive-preview-pending size-[6.7cqw] [grid-area:1/1]" strokeWidth={1.55} />
              <FileCheck2 className="receive-preview-complete size-[6.7cqw] [grid-area:1/1]" strokeWidth={1.65} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[4.1cqw] leading-[1.25] font-semibold">{transferExample.name}</p>
              <p className="mt-[0.8cqw] text-[3.4cqw] leading-none text-[#c9bad9]">{transferExample.size}</p>
            </div>
          </div>
          <div className="mt-[3cqw] h-[1.3cqw] overflow-hidden rounded-full bg-white/14">
            <div className="receive-preview-progress h-full origin-left rounded-full bg-linear-to-r from-[#9d73ec] to-[#e4caff]" />
          </div>
          <div className="mt-[2.4cqw] grid text-[3.45cqw] leading-none font-semibold text-[#e3ccff]">
            <span className="receive-preview-pending [grid-area:1/1]">Téléchargement…</span>
            <span className="receive-preview-complete [grid-area:1/1]">Fichier reçu</span>
          </div>
        </div>
      </div>
    </div>
  );
}
