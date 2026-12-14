/** Safely parses a JSON request body, returning null instead of throwing 500 on malformed JSON. */
export async function parseJsonBody<T = Record<string, unknown>>(
  req: Request
): Promise<T | null> {
  try {
    const data = await req.json();
    if (data && typeof data === "object") {
      return data as T;
    }
    return null;
  } catch {
    return null;
  }
}
