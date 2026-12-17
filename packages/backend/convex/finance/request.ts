export class SyncError extends Error {}

export function required(value?: string) {
  if (!value?.trim()) throw new SyncError("missing");
  return value.trim();
}

export async function fetchJson(url: string, authorization: string, body?: unknown): Promise<unknown> {
  const response = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: authorization, "Content-Type": "application/json", Accept: "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 401 || response.status === 403) throw new SyncError("denied");
  if (response.status === 429) throw new SyncError("rate");
  if (!response.ok) throw new SyncError("http-" + response.status);
  return response.json();
}

// Ne jamais conserver les réponses brutes, les erreurs réseau ou les secrets.
export async function capture<T>(read: () => Promise<T>) {
  try {
    return { value: await read(), at: Date.now() };
  } catch (error) {
    return { error: error instanceof SyncError ? error.message : "unavailable" };
  }
}
