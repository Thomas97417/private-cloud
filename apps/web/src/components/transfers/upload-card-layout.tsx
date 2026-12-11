import type { ComponentProps, ReactNode } from "react";

import { CardContent, CardFooter, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function UploadCardContent({
  className,
  ...props
}: ComponentProps<typeof CardContent>) {
  return (
    <CardContent
      className={cn(
        "min-h-0 flex-1 overflow-y-auto bg-[radial-gradient(ellipse_at_50%_0%,var(--accent),transparent_78%)] py-4 sm:py-5",
        "[scrollbar-color:var(--input)_transparent] [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        className,
      )}
      {...props}
    />
  );
}

export function UploadCardHeading({
  title,
  description,
  icon,
  indicator,
  className,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  indicator?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground [&_svg]:size-5"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <CardTitle
          tabIndex={-1}
          data-upload-focus=""
          className="text-xl outline-none sm:text-2xl"
        >
          {title}
        </CardTitle>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {indicator}
    </div>
  );
}

export function UploadCardFooter({
  className,
  ...props
}: ComponentProps<typeof CardFooter>) {
  return (
    <CardFooter
      className={cn(
        "min-h-17 shrink-0 justify-between gap-2 bg-background/50 py-3",
        "[&_button]:h-auto [&_button]:min-h-9 [&_button]:min-w-0 [&_button]:shrink [&_button]:rounded-full [&_button]:py-1 [&_button]:leading-tight [&_button]:whitespace-normal",
        className,
      )}
      {...props}
    />
  );
}
