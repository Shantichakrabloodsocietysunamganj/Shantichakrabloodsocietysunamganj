import { NextRequest } from "next/server";
import { getClientIp } from "@/lib/ip";
import { BodyReadError, readBoundedText } from "@/lib/bounded-body";
import {
  MAX_BODY_BYTES,
  cacheGet,
  cacheKey,
  cacheSet,
  geminiOnce,
  geminiStream,
  openaiOnce,
  openaiStream,
  rateOk,
  sanitize,
  type ChatMessage,
} from "./chat-core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ---------------------------------------------------------------------
// POST handler
// ---------------------------------------------------------------------
const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!rateOk(ip)) return json({ error: "rate_limited" }, 429);

  // Count raw bytes while reading, including chunked/multibyte requests.
  let raw: string;
  try {
    raw = await readBoundedText(req, MAX_BODY_BYTES);
  } catch (error) {
    if (error instanceof BodyReadError) return json({ error: error.code }, error.status);
    return json({ error: "invalid_body" }, 400);
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  const history = sanitize(body);
  if (!history.length) return json({ error: "empty" }, 400);

  const wantsStream =
    req.headers.get("accept")?.includes("text/event-stream") ||
    (body && typeof body === "object" && (body as { stream?: boolean }).stream === true);

  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const geminiModel = process.env.GEMINI_MODEL || "gemini-1.5-flash";

  // No AI provider is configured. The assistant is not broken: the client
  // answers from its own knowledge base, so say so instead of 502-ing.
  if (!geminiKey && !openaiKey) {
    return json({ error: "no_provider" }, 501);
  }

  // Cache hit — single-turn FAQ only.
  const ck = cacheKey(history);
  if (!wantsStream && ck) {
    const hit = cacheGet(ck);
    if (hit) return json({ reply: hit, cached: true }, 200);
  }

  // ── STREAMING MODE (SSE) ──
  if (wantsStream) {
    const encoder = new TextEncoder();
    let cancelled = false;
    const stream = new ReadableStream({
      async start(controller) {
        const send = (event: string, data: string) => {
          if (!cancelled) controller.enqueue(encoder.encode(`event: ${event}\ndata: ${data}\n\n`));
        };
        let fullReply = "";
        try {
          const primary = geminiKey
            ? geminiStream(history, geminiKey, geminiModel)
            : openaiStream(history, openaiKey!);
          try {
            for await (const chunk of primary) {
              if (cancelled) return;
              fullReply += chunk;
              send("token", JSON.stringify({ t: chunk }));
            }
          } catch (error) {
            // Once text is visible, a different answer cannot be appended to
            // it. Only retry a provider that failed before producing any text.
            if (cancelled) return;
            if (!geminiKey || !openaiKey || fullReply) throw error;
            for await (const chunk of openaiStream(history, openaiKey)) {
              if (cancelled) return;
              fullReply += chunk;
              send("token", JSON.stringify({ t: chunk }));
            }
          }
          if (cancelled) return;
          if (fullReply) {
            if (ck) cacheSet(ck, fullReply);
            send("done", JSON.stringify({ reply: fullReply }));
          } else {
            send("error", "empty");
          }
        } catch {
          // Incomplete output is never a successful/cacheable answer.
          send("error", "provider_error");
        } finally {
          if (!cancelled) controller.close();
        }
      },
      cancel() { cancelled = true; },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "private, no-store, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  }

  // ── NON-STREAMING MODE (backwards compatible) ──
  if (!geminiKey && !openaiKey) {
    return json({ error: "no_key" }, 503);
  }

  const attempts: Array<() => Promise<string>> = geminiKey
    ? [() => geminiOnce(history, geminiKey, geminiModel)]
    : [];
  if (openaiKey) attempts.push(() => openaiOnce(history, openaiKey));

  for (const attempt of attempts) {
    try {
      const reply = await attempt();
      if (reply) {
        if (ck) cacheSet(ck, reply);
        return json({ reply }, 200);
      }
    } catch {
      // fall through to the next provider
    }
  }

  return json({ error: "provider_error" }, 502);
}
