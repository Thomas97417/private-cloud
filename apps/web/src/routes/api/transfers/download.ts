import { createFileRoute } from "@tanstack/react-router";

async function handleDownload({ request }: { request: Request }) {
  const { downloadTransfer } = await import("@/lib/transfer-archive-server");
  return downloadTransfer(request, "file");
}

export const Route = createFileRoute("/api/transfers/download")({
  server: {
    handlers: { GET: handleDownload, POST: handleDownload },
  },
});
