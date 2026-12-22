/** Request size enforcement in bytes, before JSON parsing/provider calls. */
export class BodyReadError extends Error {
  constructor(public readonly code: "too_large" | "invalid_body", public readonly status: 413 | 400) {
    super(code);
    this.name = "BodyReadError";
  }
}

export async function readBoundedText(request: Request, maxBytes: number): Promise<string> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) throw new RangeError("Invalid body limit");
  const length = request.headers.get("content-length");
  // A header can reject early but can never authorize a larger streamed body.
  if (length && /^\d+$/.test(length) && BigInt(length) > BigInt(maxBytes)) {
    try { await request.body?.cancel(); } catch { /* Do not leak stream internals. */ }
    throw new BodyReadError("too_large", 413);
  }
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) throw new BodyReadError("too_large", 413);
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } catch (error) {
    try { await reader.cancel(); } catch { /* Preserve the safe error contract. */ }
    if (error instanceof BodyReadError) throw error;
    throw new BodyReadError("invalid_body", 400);
  } finally {
    reader.releaseLock();
  }
}
