import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function ScrollArea({
  className,
  children,
  viewportProps,
  contentProps,
}: {
  className?: string;
  children: ReactNode;
  viewportProps?: Omit<ScrollAreaPrimitive.Viewport.Props, "children" | "className">;
  contentProps?: Omit<ScrollAreaPrimitive.Content.Props, "children">;
}) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn("flex min-h-0 flex-col", className)}
    >
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        className="flex min-h-0 flex-1 flex-col focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        {...viewportProps}
      >
        <ScrollAreaPrimitive.Content style={{ minWidth: 0 }} {...contentProps}>
          {children}
        </ScrollAreaPrimitive.Content>
      </ScrollAreaPrimitive.Viewport>
      <ScrollAreaPrimitive.Scrollbar
        data-slot="scroll-area-scrollbar"
        className="group/scrollbar z-10 flex w-2.5 justify-center py-1.5"
      >
        <ScrollAreaPrimitive.Thumb className="w-1.5 rounded-full bg-muted-foreground/55 group-hover/scrollbar:bg-muted-foreground/80" />
      </ScrollAreaPrimitive.Scrollbar>
    </ScrollAreaPrimitive.Root>
  );
}
