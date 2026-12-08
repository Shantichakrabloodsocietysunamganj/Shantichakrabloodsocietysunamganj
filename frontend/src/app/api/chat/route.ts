import { NextRequest } from "next/server";
import { getClientIp } from "@/lib/ip";
import { site } from "@/data/site";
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
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!rateOk(ip)) return json({ error: "rate_limited" }, 429);

  // Body size limit before parsing.
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return json({ error: "too_large" }, 413);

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
    if (hit) return Response.json({ reply: hit, cached: true });
  }

  // ── STREAMING MODE (SSE) ──
  if (wantsStream) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (event: string, data: string) => {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${data}\n\n`));
        };
        let fullReply = "";
        try {
          let streamGen: AsyncGenerator<string, void, void> | null = null;
          if (geminiKey) {
            streamGen = geminiStream(history, geminiKey, geminiModel);
          } else if (openaiKey) {
            streamGen = openaiStream(history, openaiKey);
          } else {
            send("error", "no_provider");
            controller.close();
            return;
          }

          try {
            for await (const chunk of streamGen) {
              fullReply += chunk;
              send("token", JSON.stringify({ t: chunk }));
            }
          } catch {
            // Primary provider failed mid-stream — try the fallback once.
            if (geminiKey && openaiKey) {
              try {
                for await (const chunk of openaiStream(history, openaiKey)) {
                  fullReply += chunk;
                  send("token", JSON.stringify({ t: chunk }));
                }
              } catch {
                /* fallback also failed */
              }
            }
          }

          if (fullReply) {
            if (ck) cacheSet(ck, fullReply);
            send("done", JSON.stringify({ reply: fullReply }));
          } else {
            send("error", "empty");
          }
        } catch {
          // Generic error — no provider internals leak to the client.
          send("error", "provider_error");
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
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
        return Response.json({ reply });
      }
    } catch {
      // fall through to the next provider
    }
  }

  return json({ error: "provider_error" }, 502);
}
