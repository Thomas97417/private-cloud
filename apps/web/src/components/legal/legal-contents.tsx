import { Link, useHydrated } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, List } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { LegalSection } from "./legal-page";

type LegalContentsProps = {
  sections: LegalSection[];
  relatedTo: "/terms" | "/privacy";
};

export function LegalContents({ sections, relatedTo }: LegalContentsProps) {
  const hydrated = useHydrated();
  const [current, setCurrent] = useState(sections[0].id);

  useEffect(() => {
    const headings = sections.map(({ id }) => document.getElementById(id)!);
    let offset = 0;

    function updateCurrent() {
      const bottom = window.scrollY + window.innerHeight;
      if (bottom >= document.documentElement.scrollHeight - 1) {
        // Several anchors can share the same scroll position near the footer.
        const target = headings.find(
          (heading) =>
            heading.matches(":target") &&
            heading.getBoundingClientRect().top >= offset - 1,
        );
        setCurrent(target?.id ?? headings[headings.length - 1].id);
        return;
      }

      const passed = headings.filter(
        (heading) => heading.getBoundingClientRect().top <= offset + 1,
      );
      setCurrent(passed.at(-1)?.id ?? headings[0].id);
    }

    function measure() {
      offset =
        parseFloat(
          getComputedStyle(document.documentElement).scrollPaddingTop,
        ) + parseFloat(getComputedStyle(headings[0]).scrollMarginTop);
      updateCurrent();
    }

    measure();
    window.addEventListener("scroll", updateCurrent, { passive: true });
    window.addEventListener("hashchange", updateCurrent);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", updateCurrent);
      window.removeEventListener("hashchange", updateCurrent);
      window.removeEventListener("resize", measure);
    };
  }, [sections]);

  const links = sections.map(({ id, title }, index) => (
    <a
      key={id}
      href={`#${id}`}
      aria-current={current === id ? "location" : undefined}
      className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=location]:bg-accent aria-[current=location]:font-semibold aria-[current=location]:text-accent-foreground"
    >
      <span aria-hidden="true" className="text-xs tabular-nums">
        {String(index + 1).padStart(2, "0")}
      </span>
      {title}
    </a>
  ));

  const related = (
    <Link
      to={relatedTo}
      className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-primary underline-offset-4 hover:underline"
    >
      {relatedTo === "/terms"
        ? "Conditions d’utilisation"
        : "Politique de confidentialité"}
      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
    </Link>
  );

  return (
    <nav
      aria-label="Sommaire"
      className="sticky top-(--site-header-height) z-10 bg-background/95 py-3 backdrop-blur-md md:top-27 md:max-h-[calc(100dvh-8rem)] md:overflow-y-auto md:py-0 print:hidden"
    >
      <div className="hidden md:block">
        <p className="mb-4 px-3 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          Sommaire
        </p>
        <div className="grid gap-1">{links}</div>
        <div className="mx-3 mt-5 border-t pt-3">{related}</div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={!hydrated}
          render={
            <Button
              variant="outline"
              className="h-11 w-full justify-start md:hidden"
            />
          }
        >
          <List aria-hidden="true" />
          Sommaire
          <ChevronDown aria-hidden="true" className="ml-auto" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="p-1">
          {links.map((link) => (
            <DropdownMenuItem key={link.key} render={link} />
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem render={related} />
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}
