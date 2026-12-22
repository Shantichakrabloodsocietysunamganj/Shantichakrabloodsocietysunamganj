/** Bounded SSE data reader shared by provider adapters; no provider secrets. */
export async function* providerEvents(
  stream: ReadableStream<Uint8Array>,
  timeoutMs = 25_000,
): AsyncGenerator<string, void, void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const deadline = Date.now() + timeoutMs;
  let buffer = "";
  try {
    while (true) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) throw new Error("Provider stream timeout");
      let timer: ReturnType<typeof setTimeout> | undefined;
      let result: ReadableStreamReadResult<Uint8Array>;
      try {
        result = await Promise.race([
          reader.read(),
          new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Provider stream timeout")), remaining); }),
        ]);
      } finally { clearTimeout(timer); }
      buffer += decoder.decode(result.value, { stream: !result.done });
      let boundary: RegExpExecArray | null;
      while ((boundary = /\r?\n\r?\n/.exec(buffer))) {
        if (boundary.index > 64_000) throw new Error("Provider event too large");
        const frame = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        const lines = frame.split(/\r?\n/).filter(line => line.startsWith("data:"));
        if (lines.length) yield lines.map(line => line.slice(5).trimStart()).join("\n");
      }
      if (buffer.length > 64_000) throw new Error("Provider event too large");
      if (result.done) {
        if (buffer.trim()) throw new Error("Truncated provider event");
        return;
      }
    }
  } finally {
    try { await reader.cancel(); } catch { /* Caller gets only a safe route error. */ }
    reader.releaseLock();
  }
}
