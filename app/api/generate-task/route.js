export const dynamic = "force-dynamic";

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

    const BACKEND_URL = process.env.BACKEND_URL;
    const VYZEN_KEY = process.env.VYZEN_BACKEND_KEY || "";

    const r = await fetch(`${BACKEND_URL}/gen_task`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-vyzen-key": VYZEN_KEY
      },
      body: JSON.stringify({ caption }),
      cache: "no-store",
    });

    const txt = await r.text();
    let data;
    try { data = JSON.parse(txt); } catch {
      return resp(502, { error: "Non-JSON from backend", detail: txt.slice(0, 500) });
    }
    if (!r.ok) return resp(r.status, { error: data.detail || "Backend error", detail: txt.slice(0, 500) });

    return resp(200, { task: data.task });
  } catch (e) {
    return resp(500, { error: String(e.message || e) });
  }
}
