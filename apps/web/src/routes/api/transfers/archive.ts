import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/transfers/archive")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { downloadTransferArchive } = await import(
          "@/lib/transfer-archive-server"
        );
        return downloadTransferArchive(request);
      },
    },
  },
});
