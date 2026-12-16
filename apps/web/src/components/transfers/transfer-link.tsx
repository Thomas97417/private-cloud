import { api } from "@private-cloud/backend/convex/_generated/api";
import { Link } from "@tanstack/react-router";
import { useConvex, useConvexAuth } from "convex/react";
import type { ComponentProps } from "react";

export function TransferLink({
  onFocus,
  onPointerEnter,
  ...props
}: Omit<ComponentProps<"a">, "href">) {
  const convex = useConvex();
  const { isAuthenticated } = useConvexAuth();

  function prewarmBilling() {
    if (isAuthenticated) {
      convex.prewarmQuery({ query: api.billing.getAccount, args: {} });
    }
  }

  return (
    <Link
      {...props}
      to="/transfert"
      onFocus={(event) => {
        onFocus?.(event);
        if (!event.defaultPrevented) prewarmBilling();
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (!event.defaultPrevented) prewarmBilling();
      }}
    />
  );
}
