export const dynamic = "force-dynamic";

const OLLAMA_URL = (process.env.OLLAMA_URL || "").replace(/\/+$/, "");
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3.1";

function json(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export async function POST(req) {
  try {
    if (!OLLAMA_URL) return json(500, { error: "OLLAMA_URL env not set" });

    const body = await req.json().catch(() => ({}));
    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (messages.length === 0) return json(400, { error: "messages[] required" });

    const r = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        messages,
        options: { temperature: 0.6, top_p: 0.9, num_predict: 256 },
      }),
    });

    const ct = r.headers.get("content-type") || "";
    const txt = await r.text();

    if (!r.ok) return json(r.status, { error: `Ollama error ${r.status}`, detail: txt.slice(0, 400) });
    if (!ct.includes("application/json")) return json(502, { error: "Upstream non-JSON", detail: txt.slice(0, 400) });

    const data = JSON.parse(txt);
    const reply = data?.message?.content?.trim?.() || "";
    if (!reply) return json(502, { error: "Empty reply from model" });

    return json(200, { reply });
  } catch (e) {
    return json(500, { error: String(e.message || e) });
  }
}
