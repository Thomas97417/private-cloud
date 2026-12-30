import { createFileRoute } from "@tanstack/react-router";

async function handleDownload({ request }: { request: Request }) {
  const { downloadTransfer } = await import("@/lib/transfer-archive-server");
  return downloadTransfer(request, "archive");
}

export const Route = createFileRoute("/api/transfers/archive")({
  server: {
    handlers: { GET: handleDownload, POST: handleDownload },
  },
});
