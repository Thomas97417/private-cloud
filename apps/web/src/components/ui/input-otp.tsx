import { OTPInput, OTPInputContext } from "input-otp";
import { useContext, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function InputOTP({ containerClassName, ...props }: ComponentProps<typeof OTPInput>) {
  return (
    <OTPInput
      data-slot="input-otp"
      containerClassName={cn("flex items-center gap-2", containerClassName)}
      {...props}
    />
  );
}

export function InputOTPGroup({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="input-otp-group"
      aria-hidden="true"
      className={cn("flex items-center justify-center", className)}
      {...props}
    />
  );
}

export function InputOTPSlot({ index, className }: { index: number; className?: string }) {
  const { char, isActive, hasFakeCaret } = useContext(OTPInputContext).slots[index];
  return (
    <span
      data-slot="input-otp-slot"
      data-active={isActive || undefined}
      className={cn("relative grid place-items-center", className)}
    >
      {hasFakeCaret ? (
        <span className="h-[1.1em] w-0.5 bg-current motion-safe:animate-pulse" />
      ) : char ?? <span className="opacity-40">·</span>}
    </span>
  );
}
