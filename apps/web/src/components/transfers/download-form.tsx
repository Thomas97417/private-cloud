import { useId, useState, type ReactNode } from "react";

interface DownloadFormProps {
  token: string;
  fileIndex?: number;
  children: ReactNode;
  onUnavailable: () => void;
  onError: (message: string) => void;
}

export function DownloadForm({
  token,
  fileIndex,
  children,
  onUnavailable,
  onError,
}: DownloadFormProps) {
  const target = useId();
  const [requested, setRequested] = useState(false);

  return (
    <form
      action={fileIndex === undefined ? "/api/transfers/archive" : "/api/transfers/file"}
      method="post"
      target={target}
      onSubmit={(event) => {
        if (window.location.hash !== `#${token}`) {
          event.preventDefault();
          return;
        }
        onError("");
        setRequested(true);
      }}
    >
      <input type="hidden" name="token" value={token} />
      {fileIndex !== undefined && <input type="hidden" name="fileIndex" value={fileIndex} />}
      {children}
      <p role="status" className="sr-only">
        {requested ? "Téléchargement demandé." : ""}
      </p>
      <iframe
        name={target}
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
          setRequested(false);
          if (result.querySelector('[data-archive-error="unavailable"]')) {
            onUnavailable();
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
