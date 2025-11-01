export const dynamic = "force-dynamic";

const BACKEND_URL = process.env.VYZEN_BACKEND_URL; // e.g. https://backendtask.ngrok.app
const BACKEND_KEY = process.env.VYZEN_BACKEND_KEY || "dev-very-secret-key";

function resp(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" }
  });
}

export async function POST(req) {
  try {
    const body = await req.json();
    // body should contain: { model, messages, stream:false, options? }
    const r = await fetch(`${BACKEND_URL}/chat`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-vyzen-key": BACKEND_KEY
      },
      body: JSON.stringify(body)
    });
    const text = await r.text();
    let data; try { data = JSON.parse(text); } catch { return resp(502, { error: "Invalid JSON from backend", detail: text.slice(0,500) }); }
    if (!r.ok) return resp(r.status, data);
    return resp(200, data);
  } catch (e) {
    return resp(500, { error: String(e.message || e) });
  }
}
