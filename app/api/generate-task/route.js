export const dynamic = "force-dynamic"; // avoid caching

function resp(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export async function POST(req) {
  try {
    const { caption } = await req.json().catch(() => ({}));
    if (!caption) return resp(400, { error: "Missing caption" });

    const url = process.env.OLLAMA_URL || "https://shelley-helmed-penney.ngrok-free.dev";
    const model = process.env.OLLAMA_MODEL || "llama3.1";

    // Build a clear prompt for actions/logic
    const prompt = `You are an assistant that proposes human-like next actions based on an image caption.
Caption: "${caption}"
Return 3–5 concise, creative actions a person could take next. 
Use a simple numbered list. No explanations beyond the items.`;

    const r = await fetch(`${url}/api/generate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model,
        prompt,
        stream: false, // single JSON response instead of JSONL stream
        options: { temperature: 0.7 },
      }),
    });

    // If Ollama is not reachable, it may return HTML from a proxy—guard against that:
    const ct = r.headers.get("content-type") || "";
    const txt = await r.text();

    if (!r.ok) {
      return resp(r.status, {
        error: `Ollama error (${r.status})`,
        detail: txt.slice(0, 500),
      });
    }
    if (!ct.includes("application/json")) {
      return resp(502, {
        error: "Upstream returned non-JSON (is Ollama running?)",
        detail: txt.slice(0, 500),
      });
    }

    let data;
    try {
      data = JSON.parse(txt);
    } catch {
      return resp(502, {
        error: "Invalid JSON from Ollama",
        detail: txt.slice(0, 500),
      });
    }

    const task = (data.response || "").trim();
    if (!task) return resp(502, { error: "Empty response from model" });

    return resp(200, { task });
  } catch (e) {
    return resp(500, { error: String(e.message || e) });
  }
}
