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
      <div className="absolute inset-y-[7%] right-[12%] left-[6%] grid place-items-center bg-[radial-gradient(ellipse_57%_24%_at_50%_50%,#27134e99,transparent)] [container-type:inline-size]">
        <div className="grid w-[52%] justify-items-center gap-[6cqw]">
          <span data-upload-source="" className="relative grid size-[29cqw] place-items-center text-[#f7ebff] drop-shadow-[0_1px_3px_#1c0d3d9c]">
            <FileText className="size-[23cqw]" strokeWidth={1.55} />
            <span className="transfer-preview-confirmed absolute right-0 bottom-0 grid size-[11cqw] place-items-center rounded-full bg-[#edddff] text-[#48276a]">
              <Check className="size-[70%]" strokeWidth={2.8} />
            </span>
          </span>
          <div className="h-[max(1px,1.65cqw)] w-full overflow-hidden rounded-full bg-white/22">
            <div className="upload-phone-progress h-full origin-left rounded-full bg-[#efdcff]" />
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
