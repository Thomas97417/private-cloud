import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUp } from "lucide-react";

import { Brand } from "./brand";
import { TransferCallout } from "./footer/transfer-callout";
import { Button } from "./ui/button";

const footerLink =
  "inline-flex min-h-9 items-center rounded-sm underline-offset-4 transition-colors hover:text-foreground hover:underline aria-[current=page]:text-foreground aria-[current=page]:underline";

export function SiteFooter() {
  const home = useRouterState({
    select: (state) => state.location.pathname === "/",
  });

  return (
    <footer className="border-t bg-accent/35">
      <div className="site-container">
        {home && <TransferCallout />}

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-4 sm:py-5 md:grid-cols-[1fr_auto_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Brand />
          </div>
          <nav
            aria-label="Informations légales"
            className="flex flex-wrap gap-x-5 text-sm text-muted-foreground sm:gap-x-6"
          >
            <Link to="/pricing" className={footerLink}>
              Tarifs
            </Link>
            <Link to="/terms" className={footerLink}>
              Conditions d’utilisation
            </Link>
            <Link to="/privacy" className={footerLink}>
              Confidentialité
            </Link>
          </nav>
          <Button
            type="button"
            variant="outline"
            className="group w-10 justify-self-end rounded-full p-0 text-muted-foreground hover:text-foreground sm:w-auto sm:px-3.5"
            onClick={() => {
              document.getElementById("contenu")?.focus({ preventScroll: true });
              window.scrollTo({ top: 0 });
            }}
          >
            <ArrowUp
              aria-hidden="true"
              className="motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5"
            />
            <span className="sr-only sm:not-sr-only">Retour en haut</span>
          </Button>
        </div>
      </div>
    </footer>
  );
}
