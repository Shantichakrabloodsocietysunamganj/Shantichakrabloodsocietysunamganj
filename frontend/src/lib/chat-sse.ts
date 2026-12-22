/** Consume our chat protocol. Tokens alone never constitute a complete reply. */
export async function readChatStream(
  stream: ReadableStream<Uint8Array>,
  onText: (text: string) => void,
): Promise<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let buffer = "";
  let text = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      let boundary: RegExpExecArray | null;
      while ((boundary = /\r?\n\r?\n/.exec(buffer))) {
        const event = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        const lines = event.split(/\r?\n/);
        const type = lines.find(line => line.startsWith("event:"))?.slice(6).trim();
        const data = lines.filter(line => line.startsWith("data:")).map(line => line.slice(5).trimStart()).join("\n");
        if (type === "error") throw new Error("Chat stream failed");
        if (type !== "token" && type !== "done") continue;
        const payload = JSON.parse(data);
        if (type === "token") {
          if (typeof payload?.t !== "string") throw new Error("Invalid chat token");
          text += payload.t;
          onText(text);
        } else {
          if (!text || typeof payload?.reply !== "string" || payload.reply !== text) {
            throw new Error("Invalid chat completion");
          }
          return text;
        }
      }
      if (done) throw new Error("Chat stream ended without completion");
    }
  } finally {
    try { await reader.cancel(); } catch { /* The caller handles the safe failure. */ }
    reader.releaseLock();
  }
}
