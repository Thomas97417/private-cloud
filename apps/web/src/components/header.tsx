import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { authClient, isSessionActive } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

import { Brand } from "./brand";
import { buttonVariants } from "./ui/button";
import UserMenu from "./user-menu";

const navLink =
  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&.active]:bg-accent [&.active]:text-accent-foreground";

export default function Header({
  initiallyAuthenticated,
}: {
  initiallyAuthenticated: boolean;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const receiving = pathname === "/t";
  const { data: session, isPending } = authClient.useSession();
  const isAuthenticated = isPending
    ? initiallyAuthenticated
    : isSessionActive(session);

  return (
    <header
      className={cn(
        "sticky top-0 z-30 border-b",
        pathname === "/" ? "bg-background backdrop-blur-[2px]" : "bg-background/95 backdrop-blur-md",
      )}
    >
      <div className="site-container flex h-16 items-center justify-between gap-3 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-5 lg:h-[4.5rem]">
        <Brand />
        <div className="hidden md:block">
          {!receiving && (
            <nav
              aria-label="Navigation principale"
              className="flex items-center gap-1"
            >
              <Link
                to="/"
                activeOptions={{ exact: true, includeHash: true }}
                className={navLink}
              >
                Accueil
              </Link>
              <Link to="/upload" className={navLink}>
                Envoyer
              </Link>
              {isAuthenticated ? (
                <Link to="/settings" className={navLink}>
                  Paramètres
                </Link>
              ) : (
                <Link
                  to="/"
                  hash="fonctionnement"
                  activeOptions={{ exact: true, includeHash: true }}
                  className={navLink}
                >
                  Comment ça marche
                </Link>
              )}
            </nav>
          )}
        </div>
        {!receiving && (
          <div className="justify-self-end">
            {isAuthenticated ? (
              <UserMenu />
            ) : (
              <Link
                to="/sign-in"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "gap-2 px-3",
                })}
              >
                Connexion{" "}
                <ArrowUpRight aria-hidden="true" className="hidden sm:block" />
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
