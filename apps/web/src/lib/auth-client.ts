import { convexClient } from "@convex-dev/better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [convexClient()],
});

type SessionState = ReturnType<typeof authClient.useSession>;

const sessionStore: {
  get(): SessionState;
  listen(listener: (state: SessionState) => void): () => void;
} = authClient.$store.atoms.session;

export function isSessionActive(data: SessionState["data"]) {
  return Boolean(data && new Date(data.session.expiresAt).getTime() > Date.now());
}

function isSessionResolving({ data, isPending, isRefetching }: SessionState) {
  return isPending || (isRefetching && !isSessionActive(data));
}

async function readSession(): Promise<SessionState> {
  const state = sessionStore.get();
  if (!isSessionResolving(state)) return state;

  return new Promise((resolve) => {
    const unsubscribe = sessionStore.listen((next) => {
      if (isSessionResolving(next)) return;
      unsubscribe();
      resolve(next);
    });
  });
}

let sessionRefresh: Promise<void> | undefined;

export async function hasClientSession() {
  const state = await readSession();
  if (!state.data) return false;
  if (isSessionActive(state.data)) return true;

  sessionRefresh ??= state.refetch().finally(() => {
    sessionRefresh = undefined;
  });
  await sessionRefresh;
  return isSessionActive(sessionStore.get().data);
}
