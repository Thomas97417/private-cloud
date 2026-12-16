import { Toast as ToastPrimitive } from "@base-ui/react/toast";
import {
  CircleAlert,
  CircleCheck,
  Info,
  Loader2,
  type LucideIcon,
  TriangleAlert,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./toast.css";

const toast = ToastPrimitive.createToastManager();

const icons = new Map<string, LucideIcon>([
  ["success", CircleCheck],
  ["info", Info],
  ["error", CircleAlert],
  ["warning", TriangleAlert],
  ["loading", Loader2],
]);

function ToastIcon({ type }: { type?: string }) {
  const Icon = type && icons.get(type);
  if (!Icon) return null;

  return (
    <span
      data-slot="toast-icon"
      aria-hidden="true"
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-md",
        type === "error"
          ? "bg-destructive/10 text-destructive"
          : "bg-accent text-primary",
      )}
    >
      <Icon
        className={cn(
          "size-5",
          type === "loading" && "motion-safe:animate-spin",
        )}
      />
    </span>
  );
}

function ToastList() {
  const { toasts } = ToastPrimitive.useToastManager();

  return toasts.map((item) => (
    <ToastPrimitive.Root
      key={item.id}
      toast={item}
      data-slot="toast"
      swipeDirection={["right", "left", "down"]}
      className={cn(
        "pointer-events-auto absolute right-0 bottom-0 w-full origin-top rounded-xl border border-primary/15 bg-card text-foreground outline-none select-none",
        "shadow-[0_16px_44px_-18px_#47258065] dark:shadow-black/40",
        "focus-visible:ring-2 focus-visible:ring-ring data-[type=error]:border-destructive/20",
      )}
    >
      <ToastPrimitive.Content
        data-slot="toast-content"
        className="flex items-start gap-3 overflow-hidden p-3 pr-2.5 motion-safe:transition-opacity data-behind:not-data-expanded:opacity-0"
      >
        <ToastIcon type={item.type} />
        <div className="flex min-h-9 min-w-0 flex-1 flex-col justify-center gap-0.5 text-balance wrap-anywhere">
          <ToastPrimitive.Title
            data-slot="toast-title"
            className="text-sm font-semibold tracking-tight"
          />
          <ToastPrimitive.Description
            data-slot="toast-description"
            className="text-[0.82rem] leading-5 text-muted-foreground"
          />
        </div>
        <ToastPrimitive.Action
          render={<Button variant="outline" size="sm" />}
        />
        <ToastPrimitive.Close
          aria-label="Fermer la notification"
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-full text-muted-foreground hover:text-foreground"
            />
          }
        >
          <X aria-hidden="true" />
        </ToastPrimitive.Close>
      </ToastPrimitive.Content>
    </ToastPrimitive.Root>
  ));
}

function Toaster({ className }: { className?: string }) {
  return (
    <ToastPrimitive.Provider toastManager={toast}>
      <ToastPrimitive.Portal data-slot="toast-portal">
        <ToastPrimitive.Viewport
          data-slot="toast-viewport"
          className={cn(
            "pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-60 mx-auto max-w-[23rem] outline-none sm:right-6 sm:bottom-6 sm:left-auto sm:w-full",
            className,
          )}
        >
          <ToastList />
        </ToastPrimitive.Viewport>
      </ToastPrimitive.Portal>
    </ToastPrimitive.Provider>
  );
}

export { toast, Toaster };
