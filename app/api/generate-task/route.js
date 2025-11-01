// app/api/generate-task/route.js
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
    const { caption } = await req.json().catch(() => ({}));
    if (!caption) return resp(400, { error: "Missing caption" });
    if (!BACKEND_URL) return resp(500, { error: "BACKEND_URL not set" });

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

    return resp(200, { task: data.task });
  } catch (e) {
    return resp(500, { error: String(e.message || e) });
  }
}
