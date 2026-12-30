import { useRef, useState, type ReactNode } from "react";

interface DownloadFormProps {
  children: ReactNode;
  token: string;
  onUnavailable: () => void;
  onExhausted: () => void;
  onError: (message: string) => void;
}

export function DownloadForm({
  children,
  token,
  onUnavailable,
  onExhausted,
  onError,
}: DownloadFormProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [phase, setPhase] = useState<"idle" | "preparing" | "requested">("idle");

  async function download(button: HTMLButtonElement) {
    if (phase === "preparing" || window.location.hash !== `#${token}`) return;
    const archive = button.name === "archive";
    const path = archive ? "/api/transfers/archive" : "/api/transfers/download";
    const body = new URLSearchParams({ token });
    if (!archive) body.set("fileIndex", button.value);
    onError("");
    setPhase("preparing");
    try {
      // A mobile download manager can reopen only the URL, without the POST body.
      const response = await fetch(`${path}?prepare=1`, { method: "POST", body, redirect: "error" });
      if (!response.ok || !response.headers.get("Content-Type")?.startsWith("application/json")) {
        await response.body?.cancel();
        throw new Error("Cannot prepare download");
      }
      const { ticket } = await response.json();
      if (typeof ticket !== "string" || !ticket) throw new Error("Missing download ticket");
      if (!frame.current || window.location.hash !== `#${token}`) {
        setPhase("idle");
        return;
      }
      frame.current.src = `${path}?ticket=${encodeURIComponent(ticket)}`;
      setPhase("requested");
    } catch {
      setPhase("idle");
      onError("Impossible de préparer le téléchargement. Réessayez.");
    }
  }

  return (
    <form
      className="contents"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const button = (event.nativeEvent as SubmitEvent).submitter;
        if (button instanceof HTMLButtonElement) void download(button);
      }}
    >
      {children}
      <p role="status" className="sr-only">
        {phase === "preparing" && "Préparation du téléchargement…"}
        {phase === "requested" && "Téléchargement demandé."}
      </p>
      <iframe
        ref={frame}
        title="Téléchargement"
        sandbox="allow-same-origin allow-downloads"
        hidden
        onLoad={(event) => {
          const result = event.currentTarget.contentDocument;
          if (
            window.location.hash !== `#${token}` ||
            !result ||
            result.URL === "about:blank"
          ) {
            return;
          }
          setPhase("idle");
          if (result.querySelector('[data-archive-error="unavailable"]')) {
            onUnavailable();
          } else if (result.querySelector('[data-archive-error="exhausted"]')) {
            onExhausted();
          } else {
            onError(result.querySelector('[data-archive-error="limited"]')
              ? "Trop de demandes. Réessayez dans quelques instants."
              : "Le téléchargement est momentanément indisponible. Réessayez.");
          }
        }}
      />
    </form>
  );
}
