export const dynamic = "force-dynamic"; // disable caching

// Point to your Ollama gateway (can be your ngrok domain)
const OLLAMA_URL = process.env.OLLAMA_URL || "https://backendtask.ngrok.app";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3.1"; // set to llama3.5 if available on your host

function j(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" }
  });
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (messages.length === 0) return j(400, { error: "messages[] required" });

    // Minimal system prompt so the bot “works for you”
    const systemPrompt = {
      role: "system",
      content:
        "You are Vyzen, an AI that helps users get things done. Be concise, actionable, and friendly. When a task is implied, outline next steps briefly."
    };

    const payload = {
      model: OLLAMA_MODEL,
      stream: false, // simpler first; switch to true later for SSE streaming
      messages: [systemPrompt, ...messages],
      options: {
        temperature: 0.6,
        top_p: 0.9,
        num_predict: 256
      }
    };

    const r = await fetch(`${OLLAMA_URL.replace(/\/+$/, "")}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });

    const text = await r.text();
    if (!r.ok) return j(r.status, { error: text.slice(0, 400) });

    // Ollama /api/chat returns {message:{role,content}, done:bool,...}
    let data;
    try { data = JSON.parse(text); }
    catch { return j(502, { error: "Upstream returned non-JSON", detail: text.slice(0, 400) }); }

    const reply = data?.message?.content?.trim?.() || "";
    if (!reply) return j(502, { error: "Empty reply from model" });

    return j(200, { reply });
  } catch (e) {
    return j(500, { error: String(e.message || e) });
  }
}
