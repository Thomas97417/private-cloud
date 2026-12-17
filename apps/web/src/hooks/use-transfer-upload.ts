import { api } from "@private-cloud/backend/convex/_generated/api";
import type { Id } from "@private-cloud/backend/convex/_generated/dataModel";
import { useAction, useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useEffect, useRef, useState } from "react";

import { useExpired } from "@/hooks/use-expired";
import { reportBrowserError } from "@/lib/sentry/browser";
import { transferError } from "@/lib/transfer-format";
import {
  makeDraftKey,
  uploadFiles,
  uploadedBytes,
  UploadFailure,
  type UploadEntry,
} from "@/lib/upload-transfer";

interface Draft {
  entries: UploadEntry[];
  shareHash: string;
  id?: Id<"transfers">;
}

interface ActiveUpload {
  controller: AbortController;
  task: Promise<void>;
}

export type TransferPhase =
  "idle" | "sending" | "processing" | "paused" | "ready";

export interface FileProgress {
  bytes: number;
  uploaded: boolean;
}

export interface SentTransfer {
  id: Id<"transfers">;
  token: string;
  expiresAt: number;
}

function readProgress(entry: UploadEntry): FileProgress {
  return { bytes: uploadedBytes(entry), uploaded: entry.uploaded };
}

export function useTransferUpload() {
  const create = useMutation(api.transfers.create);
  const getUrls = useAction(api.transferUploads.getUrls);
  const finish = useAction(api.transferUploads.finish);
  const share = useAction(api.transferDownloads.share);
  const revoke = useMutation(api.transfers.revoke);
  const draft = useRef<Draft | null>(null);
  const active = useRef<ActiveUpload | null>(null);
  const cancellingRef = useRef(false);
  const [phase, setPhase] = useState<TransferPhase>("idle");
  const [transferId, setTransferId] = useState<Id<"transfers">>();
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<FileProgress[]>([]);
  const [result, setResult] = useState<SentTransfer | null>(null);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const expired = useExpired(result?.expiresAt);

  useEffect(() => () => active.current?.controller.abort(), []);

  async function send(batch: File[], signal: AbortSignal) {
    try {
      if (!draft.current) {
        signal.throwIfAborted();
        draft.current = {
          shareHash: makeDraftKey(),
          entries: batch.map((file) => ({
            file,
            uploadedParts: new Set(),
            uploaded: false,
          })),
        };
      }
      const current = draft.current;
      current.id ??= await create({
        shareHash: current.shareHash,
        files: current.entries.map(({ file: { name, size } }) => ({
          name,
          size,
        })),
      });
      signal.throwIfAborted();
      const transferId = current.id;
      setTransferId(transferId);
      setProgress(current.entries.map(readProgress));
      await uploadFiles(
        current.entries,
        (fileIndex, parts) => getUrls({ transferId, fileIndex, parts }),
        (index, bytes) => {
          if (signal.aborted) return;
          const fileProgress = {
            bytes,
            uploaded: current.entries[index].uploaded,
          };
          setProgress((previous) =>
            previous.map((entry, i) => (i === index ? fileProgress : entry)),
          );
        },
        signal,
      );
      signal.throwIfAborted();
      setPhase("processing");
      await finish({ transferId });
      signal.throwIfAborted();
      const { token, expiresAt } = await share({ transferId });
      signal.throwIfAborted();
      setResult({ id: transferId, token, expiresAt });
      setPhase("ready");
    } catch (failure) {
      if (signal.aborted) return;
      reportBrowserError("transfer.upload", failure, failure instanceof UploadFailure ? failure.status : undefined);
      if (draft.current) setProgress(draft.current.entries.map(readProgress));
      // A rejected reservation can be retried with a fresh draft.
      if (!draft.current?.id && failure instanceof ConvexError) {
        draft.current = null;
      }
      setError(
        transferError(
          failure,
          "L’envoi est interrompu. Vous pouvez le reprendre.",
        ),
      );
      setPhase("paused");
    }
  }

  function run(batch: File[]) {
    setError("");
    setPhase("sending");
    const controller = new AbortController();
    const task = send(batch, controller.signal).finally(() => {
      if (active.current?.controller === controller) active.current = null;
    });
    active.current = { controller, task };
  }

  function start(batch: File[]) {
    if (
      phase !== "idle" ||
      !batch.length ||
      active.current ||
      cancellingRef.current
    )
      return false;
    setFiles(batch);
    setProgress(batch.map(() => ({ bytes: 0, uploaded: false })));
    run(batch);
    return true;
  }

  function resume() {
    if (phase !== "paused" || active.current || cancellingRef.current) return;
    run(files);
  }

  function reset() {
    draft.current = null;
    setPhase("idle");
    setTransferId(undefined);
    setFiles([]);
    setProgress([]);
    setResult(null);
    setError("");
  }

  async function cancel() {
    if (cancellingRef.current) return;
    cancellingRef.current = true;
    setCancelling(true);
    const running = active.current;
    running?.controller.abort();

    try {
      await running?.task;
      if (draft.current?.id) await revoke({ transferId: draft.current.id });
      reset();
    } catch (failure) {
      reportBrowserError("transfer.revoke", failure);
      setError(
        transferError(
          failure,
          result
            ? "La révocation a échoué. Réessayez."
            : "L’annulation a échoué. Réessayez.",
        ),
      );
      if (!result) setPhase("paused");
    } finally {
      cancellingRef.current = false;
      setCancelling(false);
    }
  }

  return {
    phase,
    transferId,
    files,
    progress,
    result,
    expired,
    error,
    cancelling,
    start,
    resume,
    cancel,
    reset,
  };
}
