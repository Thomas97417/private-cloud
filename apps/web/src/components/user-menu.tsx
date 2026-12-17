import { Link } from "@tanstack/react-router";
import { ArrowDownUp, ChevronDown, LogOut, Settings2, ShieldCheck } from "lucide-react";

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
            className="gap-2 rounded-full px-3"
          />
        }
      >
        <span className="lg:hidden">Compte</span>
        <span className="hidden max-w-24 truncate lg:inline-block">
          {user?.name || "Compte"}
        </span>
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
