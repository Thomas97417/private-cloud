import { Link } from "@tanstack/react-router";
import { ArrowLeft, RotateCcw, type LucideIcon } from "lucide-react";
import { useId } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import "./error-screen.css";

const actionClass = "rounded-full px-5 max-[27rem]:w-full";

type ErrorScreenProps = {
  title: string;
  accent: string;
  description: string;
  icon: LucideIcon;
  status?: string;
  details?: string;
  onRetry?: () => void;
};

export function ErrorScreen({
  title,
  accent,
  description,
  icon: Icon,
  status,
  details,
  onRetry,
}: ErrorScreenProps) {
  const titleId = useId();

  return (
    <main
      id="error-screen"
      aria-labelledby={titleId}
      className="site-container flex flex-1 items-center py-6 sm:py-10 lg:py-12"
    >
      <div className="error-panel isolate grid w-full overflow-hidden rounded-[1.65rem] text-hero-foreground sm:rounded-[2rem] md:min-h-[30rem] md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="relative z-10 min-w-0 self-center px-6 pt-10 pb-2 sm:px-10 md:py-16 md:pr-4 lg:pl-[clamp(3rem,5.5vw,5.5rem)]">
          {status && (
            <p className="mb-4 text-xs font-semibold tracking-[0.18em] text-hero-accent uppercase">
              {status}
            </p>
          )}
          <h1
            id={titleId}
            className="text-[clamp(2.45rem,6vw,5.1rem)] leading-[0.98] font-[650] tracking-[-0.065em] sm:text-[clamp(3.1rem,5.8vw,5.1rem)]"
          >
            {title}{" "}
            <em className="block font-serif text-[1.18em] leading-[0.97] font-normal tracking-[-0.038em] text-hero-accent">
              {accent}
            </em>
          </h1>
          <p className="mt-4 max-w-[37ch] text-sm leading-relaxed text-hero-muted sm:mt-5 sm:text-base">
            {description}
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5 sm:mt-7">
            {onRetry && (
              <Button
                type="button"
                size="lg"
                className={cn(actionClass, "hover:bg-white")}
                onClick={onRetry}
              >
                <RotateCcw aria-hidden="true" /> Réessayer
              </Button>
            )}
            <Link
              to="/"
              className={cn(
                buttonVariants({
                  size: "lg",
                  variant: onRetry ? "outline" : "default",
                }),
                actionClass,
                !onRetry && "hover:bg-white",
              )}
            >
              <ArrowLeft aria-hidden="true" /> Retour à l’accueil
            </Link>
          </div>
          {details && (
            <details className="mt-5 max-w-md text-xs text-hero-muted">
              <summary className="w-fit cursor-pointer rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                Détails techniques
              </summary>
              <pre className="mt-2 overflow-auto rounded-lg border border-input bg-card p-3 whitespace-pre-wrap wrap-anywhere">
                {details}
              </pre>
            </details>
          )}
        </div>
        <div
          aria-hidden="true"
          className="error-artwork pointer-events-none relative isolate grid min-h-40 place-items-center sm:min-h-48 md:min-h-0"
        >
          <span className="grid size-18 -rotate-8 place-items-center rounded-[1.3rem] border border-hero-accent/45 bg-hero/55 text-hero-accent shadow-[0_1rem_3rem_#0f0d1499,inset_0_1px_0_#fff3] outline outline-hero-accent/20 outline-offset-[0.5rem] backdrop-blur-md md:size-27 md:rounded-[1.8rem] md:outline-offset-[0.7rem]">
            <Icon className="size-8 md:size-11" strokeWidth={1.4} />
          </span>
        </div>
      </div>
    </main>
  );
}
