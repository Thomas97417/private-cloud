import { FileCheck2, FileText } from "lucide-react";

import { transferExample } from "./transfer-example";
import "./transfer-receive-preview.css";

export function ReceivePreview() {
  return (
    <div className="relative w-[94%] max-w-[30rem]">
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
        <div className="w-[82%] rounded-[3cqw] border border-white/22 bg-linear-to-b from-[#2b1944e8] to-[#1d122ce8] px-[3cqw] py-[2.8cqw] text-[#faf5ff] shadow-[0_7px_20px_#12062270]">
          <div className="flex items-center gap-[2.4cqw]">
            <div
              data-transfer-target=""
              className="grid size-[10cqw] shrink-0 place-items-center rounded-[2.4cqw] border border-white/12 bg-[#b889f6]/20 text-[#efdaff]"
            >
              <FileText className="receive-preview-file size-[5.5cqw] [grid-area:1/1]" strokeWidth={1.55} />
              <FileCheck2 className="receive-preview-complete size-[5.5cqw] [grid-area:1/1]" strokeWidth={1.65} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[clamp(0.625rem,4.35cqw,1rem)] leading-tight font-semibold">{transferExample.name}</p>
              <div className="mt-[1cqw] flex items-center gap-[1.4cqw] text-[clamp(0.5rem,3.15cqw,0.75rem)] leading-none whitespace-nowrap text-[#cbbadf]">
                <span>{transferExample.size}</span>
                <span className="size-[max(2px,0.65cqw)] shrink-0 rounded-full bg-current opacity-65" />
                <div className="grid text-[#e6cdff]">
                  <span className="receive-preview-waiting [grid-area:1/1]">En attente</span>
                  <span className="receive-preview-downloading [grid-area:1/1]">Téléchargement…</span>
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
