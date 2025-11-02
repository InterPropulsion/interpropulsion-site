// app/api/max-analyze/route.js
export const dynamic = "force-dynamic";

const BACKEND_URL = process.env.BACKEND_URL?.replace(/\/$/, "");
const VYZEN_KEY = process.env.VYZEN_BACKEND_KEY ?? "";

function resp(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export async function POST(req) {
  if (!BACKEND_URL) return resp(500, { error: "BACKEND_URL not set" });

  try {
    // forward the binary form-data exactly as-is
    const form = await req.formData();
    const file = form.get("file");
    if (!file) return resp(400, { error: "Missing file" });

    const f = new FormData();
    f.set("file", file, file.name || "image.webp");

    const r = await fetch(`${BACKEND_URL}/max_analyze`, {
      method: "POST",
      body: f,
      headers: { "x-vyzen-key": VYZEN_KEY },
      cache: "no-store",
    });

    const txt = await r.text();
    let data;
    try {
      data = JSON.parse(txt);
    } catch {
      return resp(502, { error: "Backend returned non-JSON", detail: txt.slice(0, 500) });
    }

    if (!r.ok) return resp(r.status, data);
    return resp(200, data);
  } catch (e) {
    return resp(500, { error: String(e?.message || e) });
  }
}
