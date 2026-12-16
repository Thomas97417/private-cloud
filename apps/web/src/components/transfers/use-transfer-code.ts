import { normalizeShareCode, SHARE_CODE_LENGTH } from "@private-cloud/backend/shared/share-code";
import { useLayoutEffect, useRef, useState } from "react";

import { transferError } from "@/lib/transfer-format";
import { useOpenTransfer, type OpenTransfer } from "./use-open-transfer";

const unavailable = "Ce lien ou ce code est invalide, a expiré ou a été révoqué.";

export type TransferOpenHandler = (code: string, result: OpenTransfer) => void;

export function useTransferCode(token: string, onOpen: TransferOpenHandler) {
  const open = useOpenTransfer();
  const input = useRef<HTMLInputElement>(null);
  const attempt = useRef(0);
  const [value, setValue] = useState(() => normalizeShareCode(token)?.replaceAll("-", "") ?? "");
  const [error, setError] = useState(token ? unavailable : "");
  const [pending, setPending] = useState(false);

  useLayoutEffect(() => {
    if (!token) input.current?.focus({ preventScroll: true });
    return () => { attempt.current++; };
  }, [token]);

  function update(next: string, message = "") {
    // An edited code supersedes any lookup still in flight.
    attempt.current++;
    setPending(false);
    setValue(next);
    setError(message);
  }

  function showError(message: string) {
    update(value, message);
    input.current?.focus({ preventScroll: true });
  }

  async function submit() {
    if (pending) return;
    const code = normalizeShareCode(value);
    if (!code) {
      showError(value.length < SHARE_CODE_LENGTH
        ? "Saisissez les 16 caractères du code."
        : "Les caractères 0, 1, I, L et O sont exclus.");
      return;
    }

    const current = ++attempt.current;
    setPending(true);
    setError("");
    try {
      const result = await open(code, { fresh: true });
      if (current !== attempt.current) return;
      if (!result || result.localDeadline <= Date.now()) return showError(unavailable);
      onOpen(code, result);
    } catch (failure) {
      if (current === attempt.current) {
        showError(transferError(failure, "Impossible de vérifier le code. Réessayez."));
      }
    }
  }

  return { input, value, error, pending, submit, update, showError };
}
