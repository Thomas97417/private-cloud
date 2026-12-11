import { api } from "@private-cloud/backend/convex/_generated/api";
import type { TransferFile } from "@private-cloud/backend/shared/transfers";
import { useAction } from "convex/react";
import { useEffect, useState } from "react";

export function useActiveTransferFiles(token?: string) {
  const open = useAction(api.transferDownloads.open);
  const [result, setResult] = useState<{ token: string; files: TransferFile[] | null }>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!token) return;
    let active = true;
    void open({ token }).then(
      (transfer) => {
        if (active) setResult({ token, files: transfer?.files ?? null });
      },
      () => {
        if (active) setResult({ token, files: null });
      },
    );
    return () => {
      active = false;
    };
  }, [open, attempt, token]);

  return {
    files: result?.token === token ? result?.files : undefined,
    retryFiles: () => {
      setResult(undefined);
      setAttempt((value) => value + 1);
    },
  };
}
