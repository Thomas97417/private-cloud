import { Check, FileText } from "lucide-react";

export function TransferPhone() {
  return (
    <div className="pointer-events-none absolute top-1/2 left-[22%] w-[26%] max-w-[8.25rem] -translate-1/2">
      <img
        src="/images/transfer-iphone.webp"
        alt=""
        width={404}
        height={840}
        loading="lazy"
        decoding="async"
        className="h-auto w-full drop-shadow-[0_15px_19px_#2e164c50] dark:drop-shadow-[0_15px_19px_#0c0619b0]"
      />
      <div className="absolute inset-y-[7%] right-[12%] left-[6%] grid place-items-center [container-type:inline-size]">
        <div className="grid w-[74%] justify-items-center gap-[5cqw] rounded-[12cqw] border border-white/30 bg-linear-to-b from-[#372058cc] to-[#1d1139e8] px-[9cqw] py-[8cqw] text-[#f9efff] shadow-[0_7px_18px_#220d444d]">
          <span data-upload-source="" className="grid size-[23cqw] place-items-center text-[#ead6ff]">
            <FileText className="size-[19cqw]" strokeWidth={1.6} />
          </span>
          <div className="grid justify-items-center text-[10cqw] leading-none font-medium">
            <span className="transfer-preview-pending">Envoi…</span>
            <span className="transfer-preview-confirmed flex items-center gap-[1.5cqw]">
              <Check className="size-[9cqw]" strokeWidth={2.2} /> Envoyé
            </span>
          </div>
          <div className="h-[1.6cqw] w-full overflow-hidden rounded-full bg-white/18">
            <div className="upload-phone-progress h-full origin-left rounded-full bg-[#e0c3ff]" />
          </div>
        </div>
      </div>
      <span
        data-transfer-origin=""
        className="upload-preview-origin absolute top-1/2 left-[83%] size-[12%] -translate-1/2 rounded-full bg-[radial-gradient(circle,#fff6ff96_0%,#d1a2fb52_27%,transparent_69%)]"
      />
    </div>
  );
}
