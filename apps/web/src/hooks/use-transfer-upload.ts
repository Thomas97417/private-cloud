import { api } from "@private-cloud/backend/convex/_generated/api";
import type { Id } from "@private-cloud/backend/convex/_generated/dataModel";
import { useAction, useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useEffect, useRef, useState } from "react";

import { transferError } from "@/lib/transfer-format";
import { makeShareToken, uploadFiles, uploadedBytes, type UploadEntry } from "@/lib/upload-transfer";

interface Draft {
  entries: UploadEntry[];
  token: string;
  shareHash: string;
  id?: Id<"transfers">;
}

interface ActiveUpload {
  controller: AbortController;
  task: Promise<void>;
}

export interface SentTransfer {
  id: Id<"transfers">;
  url: string;
  expiresAt: number;
}

export function useTransferUpload() {
  const create = useMutation(api.transfers.create);
  const getUrls = useAction(api.transferUploads.getUrls);
  const finish = useAction(api.transferUploads.finish);
  const revoke = useMutation(api.transfers.revoke);
  const draft = useRef<Draft | null>(null);
  const active = useRef<ActiveUpload | null>(null);
  const [phase, setPhase] = useState<"idle" | "sending" | "paused" | "ready">("idle");
  const [sent, setSent] = useState<number[]>([]);
  const [result, setResult] = useState<SentTransfer | null>(null);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => () => active.current?.controller.abort(), []);

  async function send(files: File[], signal: AbortSignal) {
    try {
      if (!draft.current) {
        const keys = await makeShareToken();
        signal.throwIfAborted();
        draft.current = {
          ...keys,
          entries: files.map((file) => ({ file, uploadedParts: new Set(), uploaded: false })),
        };
      }
      const current = draft.current;
      current.id ??= await create({
        shareHash: current.shareHash,
        files: current.entries.map(({ file: { name, size } }) => ({ name, size })),
      });
      signal.throwIfAborted();
      const transferId = current.id;
      setSent(current.entries.map(uploadedBytes));
      await uploadFiles(
        current.entries,
        (fileIndex, parts) => getUrls({ transferId, fileIndex, parts }),
        (index, bytes) => {
          if (signal.aborted) return;
          setSent((previous) => previous.map((value, i) => i === index ? bytes : value));
        },
        signal,
      );
      signal.throwIfAborted();
      const expiresAt = await finish({ transferId });
      signal.throwIfAborted();
      const url = new URL("/t", window.location.origin);
      url.hash = current.token;
      setResult({ id: transferId, url: url.href, expiresAt });
      setPhase("ready");
    } catch (failure) {
      if (signal.aborted) return;
      if (draft.current) setSent(draft.current.entries.map(uploadedBytes));
      setError(transferError(failure, "L’envoi est interrompu. Vous pouvez le reprendre."));
      // When no reservation was made, the selection can be edited before trying again.
      if (!draft.current?.id && failure instanceof ConvexError) {
        draft.current = null;
      }
      setPhase(draft.current ? "paused" : "idle");
    }
  }

  function start(files: File[]) {
    if (!files.length || active.current || cancelling) return;
    setError("");
    setPhase("sending");
    const controller = new AbortController();
    const task = send(files, controller.signal).finally(() => {
      if (active.current?.controller === controller) active.current = null;
    });
    active.current = { controller, task };
  }

  function reset() {
    draft.current = null;
    setPhase("idle");
    setResult(null);
    setSent([]);
    setError("");
  }

  async function cancel() {
    const running = active.current;
    running?.controller.abort();
    setCancelling(true);
    try {
      await running?.task;
      if (draft.current?.id) await revoke({ transferId: draft.current.id });
      reset();
    } catch (failure) {
      setError(transferError(failure, "L’annulation a échoué. Réessayez."));
      if (!result) setPhase("paused");
    } finally {
      setCancelling(false);
    }
  }

  return { phase, sent, result, error, cancelling, start, cancel, reset };
}
