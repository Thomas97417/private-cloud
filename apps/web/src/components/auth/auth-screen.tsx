import type { ReactNode } from "react";

export function AuthScreen({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby="auth-title"
      className="mx-auto my-auto w-full max-w-[27rem] py-7 lg:py-0"
    >
      <h1
        id="auth-title"
        className="text-[clamp(2.2rem,4vw,3.35rem)] leading-[1.02] font-semibold tracking-[-0.06em] text-balance"
      >
        {title}
      </h1>
      {description && (
        <p className="mt-3 max-w-[36ch] text-sm leading-relaxed text-balance text-muted-foreground sm:text-base">
          {description}
        </p>
      )}
      <div className="mt-7">{children}</div>
    </section>
  );
}
