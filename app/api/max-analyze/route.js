// app/api/max-analyze/route.js
export const dynamic = "force-dynamic";
export const runtime = "nodejs"; // <-- important: use Node runtime (not Edge)

const BACKEND_URL = (process.env.BACKEND_URL || "https://backendtask.ngrok.app").replace(/\/+$/, "");
const VYZEN_KEY   = process.env.VYZEN_BACKEND_KEY || "dev-very-secret-key";

function resp(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export async function POST(req) {
  if (!BACKEND_URL) return resp(500, { error: "BACKEND_URL not set" });

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file) return resp(400, { error: "Missing file" });

    // forward as multipart/form-data
    const f = new FormData();
    f.set("file", file, file.name || "image.webp");

    const r = await fetch(`${BACKEND_URL}/max_analyze`, {
      method: "POST",
      headers: { "x-vyzen-key": VYZEN_KEY }, // must match backend API_KEY
      body: f,
      cache: "no-store",
    });

    // Try read as JSON; if not JSON, include text for debugging
    const text = await r.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return resp(502, {
        error: "Backend returned non-JSON",
        status: r.status,
        detail: text.slice(0, 1000),
      });
    }

    // Pass through backend status & body so the UI can show real errors
    return resp(r.status, data);
  } catch (e) {
    return resp(500, { error: String(e?.message || e) });
  }
}
