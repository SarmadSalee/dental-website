export class ApiError extends Error { constructor(message: string, public status: number, public field?: string) { super(message); } }

export async function api<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, body === undefined ? { cache: "no-store" } : {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
  } catch { throw new ApiError("You seem to be offline. Check your connection and try again.", 0); }
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) throw new ApiError(data?.error ?? "The booking system is not answering. Try again in a minute.", res.status, data?.field);
  return data as T;
}
