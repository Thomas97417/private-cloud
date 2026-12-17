import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/transfers/download")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { downloadTransfer } = await import(
          "@/lib/transfer-download-server"
        );
        return downloadTransfer(request, "file");
      },
    },
  },
});
