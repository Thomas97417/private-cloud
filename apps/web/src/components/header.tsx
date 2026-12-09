import { Link, useRouterState } from "@tanstack/react-router";
import { Authenticated, Unauthenticated } from "convex/react";
import { ArrowLeftRight } from "lucide-react";

import UserMenu from "./user-menu";
import { ModeToggle } from "./mode-toggle";
import { buttonVariants } from "./ui/button";

const linkStyles =
  "text-sm text-muted-foreground transition-colors hover:text-foreground [&.active]:text-foreground [&.active]:font-medium";

export default function Header() {
  const receiving = useRouterState({ select: (state) => state.location.pathname === "/t" });

  return (
    <header lang="fr" className="border-b bg-card">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex shrink-0 items-center gap-2 text-sm font-semibold tracking-tight">
            <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
              <ArrowLeftRight aria-hidden="true" className="size-4" />
            </span>
            Private Cloud
          </Link>
          {!receiving && (
            <nav aria-label="Navigation principale" className="hidden items-center gap-4 sm:flex">
              <Authenticated>
                <Link to="/upload" className={linkStyles}>Envoyer</Link>
                <Link to="/dashboard" className={linkStyles}>Tableau de bord</Link>
                <Link to="/settings" className={linkStyles}>Paramètres</Link>
              </Authenticated>
            </nav>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ModeToggle />
          {!receiving && (
            <>
              <Authenticated>
                <UserMenu />
              </Authenticated>
              <Unauthenticated>
                <Link to="/sign-in" className={buttonVariants({ variant: "outline" })}>
                  Connexion
                </Link>
              </Unauthenticated>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
