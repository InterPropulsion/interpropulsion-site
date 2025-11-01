// app/api/chat/route.js
export const dynamic = "force-dynamic";


// add a fallback so it works even if env var is missing
const BACKEND_URL = (process.env.BACKEND_URL || "https://backendtask.ngrok.app").replace(/\/+$/, "");
const VYZEN_KEY   = process.env.VYZEN_BACKEND_KEY || "dev-very-secret-key";

function resp(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export async function POST(req) {
  try {
    const { messages } = await req.json().catch(() => ({}));
    if (!Array.isArray(messages) || messages.length === 0) {
      return resp(400, { error: "Missing messages array" });
    }
    if (!BACKEND_URL) return resp(500, { error: "BACKEND_URL not set" });

    // Take the latest user message as the “caption”
    const lastUser = [...messages].reverse().find(m => m.role === "user");
    const caption = (lastUser?.content || "").trim();
    if (!caption) return resp(400, { error: "No user text to process" });

    const r = await fetch(`${BACKEND_URL}/gen_task`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-vyzen-key": VYZEN_KEY,
      },
      body: JSON.stringify({ caption }),
      cache: "no-store",
    });

    const text = await r.text();
    let data;
    try { data = JSON.parse(text); } catch {
      return resp(502, { error: "Backend returned non-JSON", detail: text.slice(0, 400) });
    }
    if (!r.ok) return resp(r.status, { error: data.detail || "Backend error" });

    // Normalize for your chat UI (expects { reply })
    return resp(200, { reply: data.task || "(no reply)" });
  } catch (e) {
    return resp(500, { error: String(e.message || e) });
  }
}
