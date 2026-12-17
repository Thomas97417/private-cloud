import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, Menu } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import { authClient, isSessionActive } from "@/lib/auth-client";

import { Brand } from "./brand";
import { TransferLink } from "./transfers/transfer-link";
import { Button, buttonVariants } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import UserMenu from "./user-menu";
import "./header.css";

const navLink =
  "rounded-md px-2 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:px-3 [&.active]:bg-accent [&.active]:text-accent-foreground";

const heroIds: Partial<Record<string, string>> = {
  "/": "home-hero",
  "/transfert": "transfer-hero",
  "/pricing": "pricing-hero",
  "/terms": "legal-hero",
  "/privacy": "legal-hero",
};

export default function Header({
  initiallyAuthenticated,
}: {
  initiallyAuthenticated: boolean;
}) {
  const { pathname, navigationKey } = useRouterState({
    select: ({ location, resolvedLocation }) => ({
      pathname: (resolvedLocation ?? location).pathname,
      navigationKey: (resolvedLocation ?? location).state.__TSR_key,
    }),
    structuralSharing: true,
  });
  const heroId = heroIds[pathname];
  const receiving = pathname === "/t";
  const headerRef = useRef<HTMLElement>(null);
  const [heroBehindHeader, setHeroBehindHeader] = useState(true);
  const { data: session, isPending } = authClient.useSession();
  const isAuthenticated = isPending
    ? initiallyAuthenticated
    : isSessionActive(session);

  useLayoutEffect(() => {
    if (!heroId) return;
    const header = headerRef.current;
    const hero = document.getElementById(heroId);
    if (!header || !hero) {
      setHeroBehindHeader(false);
      return;
    }

    let visibility: IntersectionObserver | undefined;
    const observeHero = () => {
      const height = header.offsetHeight;
      setHeroBehindHeader(hero.getBoundingClientRect().bottom > height);
      visibility?.disconnect();
      visibility = new IntersectionObserver(([entry]) => setHeroBehindHeader(entry.isIntersecting), {
        rootMargin: `-${height}px 0px 0px`,
      });
      visibility.observe(hero);
    };

    const dimensions = new ResizeObserver(observeHero);
    dimensions.observe(header);
    observeHero();
    return () => {
      dimensions.disconnect();
      visibility?.disconnect();
    };
  }, [heroId, navigationKey]);

  return (
    <header
      ref={headerRef}
      data-hero={heroId}
      data-over-hero={heroId && heroBehindHeader ? "" : undefined}
      className="site-header sticky top-0 z-30 isolate shrink-0 text-foreground motion-safe:transition-colors motion-safe:duration-200"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 border-b bg-background/95 opacity-[var(--header-background-opacity,1)] backdrop-blur-md motion-safe:transition-opacity motion-safe:duration-200"
      />
      <div className="site-container flex h-(--site-header-height) items-center justify-between gap-3 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-5">
        <Brand />
        <div className="hidden min-[400px]:block">
          {!receiving && (
            <nav
              aria-label="Navigation principale"
              className="flex items-center gap-1"
            >
              <Link
                to="/"
                activeOptions={{ exact: true, includeHash: true }}
                className={`${navLink} hidden md:block`}
              >
                Accueil
              </Link>
              <TransferLink className={navLink}>
                Transfert
              </TransferLink>
              <Link to="/pricing" className={navLink}>
                Tarifs
              </Link>
            </nav>
          )}
        </div>
        {!receiving && (
          <div className="flex items-center gap-1 justify-self-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button size="icon" variant="ghost" aria-label="Navigation principale" className="min-[400px]:hidden">
                    <Menu aria-hidden="true" className="size-5" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem render={<Link to="/" />}>Accueil</DropdownMenuItem>
                <DropdownMenuItem render={<TransferLink />}>Transfert</DropdownMenuItem>
                <DropdownMenuItem render={<Link to="/pricing" />}>Tarifs</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
