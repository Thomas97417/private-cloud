import type { ComponentProps, ReactNode } from "react";

import { CardContent, CardFooter, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export function UploadCardContent({
  className,
  children,
  ...viewportProps
}: ComponentProps<typeof CardContent>) {
  return (
    <ScrollArea
      className="flex-1 bg-[radial-gradient(ellipse_at_50%_0%,var(--accent),transparent_78%)]"
      viewportProps={viewportProps}
      contentProps={{
        render: <CardContent />,
        className: cn("flex-1 py-4 sm:py-5", className),
      }}
    >
      {children}
    </ScrollArea>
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
