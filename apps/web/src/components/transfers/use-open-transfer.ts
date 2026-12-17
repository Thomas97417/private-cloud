import { api } from "@private-cloud/backend/convex/_generated/api";
import type { SharedTransfer } from "@private-cloud/backend/shared/transfers";
import { useQueryClient } from "@tanstack/react-query";
import { useAction } from "convex/react";
import { useCallback } from "react";

import { reportBrowserError } from "@/lib/sentry/browser";

// Keep a successful lookup just long enough to navigate from the home form to /t.
const navigationWindowMs = 3_000;

export interface OpenTransfer {
  transfer: SharedTransfer;
  localDeadline: number;
}

export function useOpenTransfer() {
  const client = useQueryClient();
  const open = useAction(api.transferDownloads.open);

  return useCallback((token: string, { fresh = false } = {}) => {
    return client.fetchQuery<OpenTransfer | null>({
      queryKey: ["transfer", token],
      retry: false,
      gcTime: navigationWindowMs,
      staleTime: ({ state }) => !fresh && state.data ? navigationWindowMs : 0,
      queryFn: async () => {
        const transfer = await open({ token });
        if (!transfer) return null;
        const localDeadline = Date.now() + transfer.expiresAt - transfer.serverTime;
        return { transfer, localDeadline };
      },
    }).catch((error) => {
      reportBrowserError("transfer.open", error);
      throw error;
    });
  }, [client, open]);
}
