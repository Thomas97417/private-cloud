import { env } from "@private-cloud/env/web";
import { useHydrated } from "@tanstack/react-router";
import { CalendarDays, Mail, Printer, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

import { LegalContents } from "./legal-contents";
import "./legal.css";

export type LegalSection = {
  id: string;
  title: string;
  icon: LucideIcon;
  content: ReactNode;
};

const operator = env.VITE_LEGAL_OPERATOR;
const contactEmail = env.VITE_LEGAL_CONTACT_EMAIL;

const contact: LegalSection = {
  id: "contact",
  title:
    operator && contactEmail
      ? "Exploitant et contact"
      : operator
        ? "Exploitant"
        : "Contact",
  icon: Mail,
  content: (
    <>
      {operator && <p>Fugace est exploité par {operator}.</p>}
      {contactEmail && (
        <p>
          Pour poser une question, signaler un abus ou exercer vos droits,
          écrivez à{" "}
          <a href={`mailto:${contactEmail}`} className="wrap-anywhere">
            {contactEmail}
          </a>
          . Ne communiquez jamais votre mot de passe.
        </p>
      )}
    </>
  ),
};

type LegalPageProps = {
  title: string;
  accent: string;
  description: string;
  sections: LegalSection[];
  relatedTo: "/terms" | "/privacy";
};

export function LegalPage({
  title,
  accent,
  description,
  sections,
  relatedTo,
}: LegalPageProps) {
  const hydrated = useHydrated();
  const chapters = operator || contactEmail ? [...sections, contact] : sections;

  return (
    <main aria-labelledby="legal-title">
      <header
        id="legal-hero"
        className="relative isolate overflow-hidden bg-hero pt-(--site-header-height) text-hero-foreground"
      >
        <div className="site-container py-8 sm:py-10 lg:py-12 print:py-6">
          <h1
            id="legal-title"
            className="text-[clamp(2.75rem,5.6vw,4.75rem)] leading-[1.04] font-[650] tracking-[-0.065em]"
          >
            {title}{" "}
            <em className="block font-serif text-[1.15em] leading-[0.98] font-normal tracking-[-0.035em] text-hero-accent sm:ml-[0.08em] sm:inline">
              {accent}
            </em>
          </h1>
          <p className="mt-4 max-w-[56ch] text-base leading-relaxed text-balance text-hero-muted sm:text-[1.06rem]">
            {description}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 text-[0.8125rem] text-hero-muted sm:mt-5 sm:gap-x-4">
            <span className="inline-flex items-center gap-2">
              <CalendarDays aria-hidden="true" className="size-4" />
              <span>
                <span className="max-[380px]:sr-only">Mise à jour le </span>
                <time dateTime="2026-12-12">12 décembre 2026</time>
              </span>
            </span>
            <span className="h-4 w-px bg-white/25 print:hidden" />
            <Button
              variant="ghost"
              size="sm"
              disabled={!hydrated}
              className="-mx-2 px-2 text-hero-foreground hover:bg-white/10 focus-visible:ring-hero-accent print:hidden"
              onClick={() => window.print()}
            >
              <Printer aria-hidden="true" /> Imprimer
            </Button>
          </div>
        </div>
      </header>

      <div className="site-container grid items-start gap-4 pb-14 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10 md:py-12 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-20 lg:py-14 xl:gap-28 print:block print:py-0">
        <LegalContents sections={chapters} relatedTo={relatedTo} />
        <article
          className="min-w-0 max-w-[46rem] divide-y"
          aria-labelledby="legal-title"
        >
          {chapters.map(({ id, title, icon: Icon, content }) => (
            <section
              key={id}
              aria-labelledby={id}
              className="py-8 first:pt-0 last:pb-0 sm:py-10 print:break-inside-avoid print:py-4"
            >
              <h2
                id={id}
                tabIndex={-1}
                className="flex scroll-mt-20 items-center gap-3 rounded-sm text-[1.4rem] leading-tight font-semibold tracking-[-0.045em] text-balance focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-[1.75rem] md:scroll-mt-6"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary print:hidden">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                {title}
              </h2>
              <div className="legal-copy mt-4 space-y-3 text-[0.97rem] leading-[1.75] text-pretty text-muted-foreground sm:text-base">
                {content}
              </div>
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}
