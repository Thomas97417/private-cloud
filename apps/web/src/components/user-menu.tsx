import { Link } from "@tanstack/react-router";
import { ArrowDownUp, ChevronDown, LogOut, Settings2, ShieldCheck, UserRound } from "lucide-react";

import { useCurrentUser } from "@/hooks/use-current-user";
import { authClient } from "@/lib/auth-client";
import { notify } from "@/lib/notify";

import { TransferLink } from "./transfers/transfer-link";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

export default function UserMenu() {
  const user = useCurrentUser();
  const initial = Array.from(user?.name.trim() ?? "")[0]?.toLocaleUpperCase(
    "fr",
  );

  async function signOut() {
    const { error } = await authClient.signOut();
    if (error) {
      notify.error("Déconnexion impossible");
      return;
    }
    window.location.assign("/");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            aria-label="Menu du compte"
            className="gap-2 rounded-full pr-2.5 pl-1"
          />
        }
      >
        <span
          aria-hidden="true"
          className="grid size-7 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground"
        >
          {initial ?? <UserRound className="size-4" />}
        </span>
        {user?.name && (
          <span className="hidden max-w-24 truncate lg:inline-block">
            {user.name}
          </span>
        )}
        <ChevronDown
          aria-hidden="true"
          className="size-3.5 text-muted-foreground"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60">
        {user && (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <span className="block truncate text-sm font-semibold text-foreground">
                  {user.name}
                </span>
                <span className="mt-1 block truncate text-xs">
                  {user.email}
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem render={<TransferLink />}>
          <ArrowDownUp aria-hidden="true" /> Transfert
        </DropdownMenuItem>
        {user?.isAdmin && (
          <DropdownMenuItem render={<Link to="/admin" />}>
            <ShieldCheck aria-hidden="true" /> Administration
          </DropdownMenuItem>
        )}
        <DropdownMenuItem render={<Link to="/settings" />}>
          <Settings2 aria-hidden="true" /> Paramètres
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => void signOut()}>
          <LogOut aria-hidden="true" /> Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
