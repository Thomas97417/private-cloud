import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { Brand } from "./brand";

const footerLink = "rounded-sm transition-colors hover:text-foreground";

export function SiteFooter() {
  const home = useRouterState({
    select: (state) => state.location.pathname === "/",
  });

  return (
    <footer className="border-t">
      <div className="site-container flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-6">
        <Brand />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
          <nav
            aria-label="Informations légales"
            className="flex flex-wrap gap-x-5 gap-y-2"
          >
            <Link to="/terms" className={footerLink}>
              Conditions d’utilisation
            </Link>
            <Link to="/privacy" className={footerLink}>
              Confidentialité
            </Link>
          </nav>
          {home && (
            <Link
              to="/upload"
              className={`inline-flex items-center gap-2 font-medium ${footerLink}`}
            >
              Envoyer des fichiers{" "}
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
