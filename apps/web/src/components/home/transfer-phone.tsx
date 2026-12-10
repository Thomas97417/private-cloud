import { BatteryFull, Check, FileText, Wifi } from "lucide-react";

import { transferExample } from "./transfer-example";

export function TransferPhone() {
  return (
    <div className="pointer-events-none absolute top-1/2 left-[22%] w-[26%] max-w-[8.25rem] -translate-1/2 -rotate-10">
      <img
        src="/images/transfer-iphone.webp"
        alt=""
        width={404}
        height={840}
        loading="lazy"
        decoding="async"
        className="h-auto w-full drop-shadow-[0_15px_19px_#2e164c50] dark:drop-shadow-[0_15px_19px_#0c0619b0]"
      />
      <div className="absolute inset-y-[5.5%] right-[11.5%] left-[6.5%] [container-type:inline-size]">
        <div className="absolute top-[2%] right-[8%] flex items-center gap-[2cqw] text-[#271940]">
          <Wifi className="size-[8cqw]" strokeWidth={2.25} />
          <BatteryFull className="size-[10cqw]" strokeWidth={2.25} />
        </div>

        <div className="absolute inset-x-0 top-[22%] bottom-[6%] flex flex-col justify-center rounded-[13cqw] border border-white/22 bg-linear-to-b from-[#291e41] to-[#191127] px-[8cqw] text-[#faf5ff] shadow-[0_6px_18px_#21094375]">
          <p className="border-b border-white/13 pb-[5cqw] text-[8.4cqw] leading-none font-semibold text-[#dbc9f5]">Private Cloud</p>
          <p className="mt-[7cqw] text-[13cqw] leading-[1.03] font-semibold tracking-tight">
            Envoyer <em className="block font-serif text-[1.12em] font-normal text-[#dcc7fc]">des fichiers</em>
          </p>
          <div className="mt-[7cqw] flex min-w-0 items-center gap-[4cqw] rounded-[7cqw] border border-white/12 bg-white/8 p-[4cqw]">
            <span data-upload-source="" className="grid size-[19cqw] shrink-0 place-items-center rounded-[5cqw] bg-[#46316a] text-[#e2ccff]">
              <FileText className="size-[11cqw]" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 text-[8cqw] leading-[1.25]">
              <p className="truncate font-medium">{transferExample.name}</p>
              <p className="mt-[1cqw] text-[#c4b5d3]">{transferExample.size}</p>
            </div>
          </div>
          <div className="mt-[7cqw] h-[2cqw] overflow-hidden rounded-full bg-white/15">
            <div className="upload-phone-progress h-full origin-left rounded-full bg-[#d7baff]" />
          </div>
          <div className="mt-[3cqw] grid text-[7.6cqw] leading-none font-medium text-[#d9c6fd]">
            <span className="transfer-preview-pending">Envoi en cours</span>
            <span className="transfer-preview-confirmed flex items-center gap-[2cqw]">
              <Check className="size-[8cqw]" strokeWidth={2.25} /> Envoyé
            </span>
          </div>
        </div>

        <span className="absolute bottom-[1.5%] left-1/2 h-[1.8cqw] w-[33%] -translate-x-1/2 rounded-full bg-white/55" />
      </div>
      <span
        data-transfer-origin=""
        className="upload-preview-origin absolute top-[56%] left-[84%] size-[16%] -translate-1/2 rounded-full bg-[radial-gradient(circle,#fff6ffb0_0%,#d1a2fb6b_25%,transparent_69%)]"
      />
    </div>
  );
}
