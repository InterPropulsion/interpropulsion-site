export const dynamic = "force-dynamic"; // avoid caching

const BACKEND_URL = process.env.BACKEND_URL; // e.g. https://backendtask.ngrok.app
const VYZEN_KEY   = process.env.VYZEN_BACKEND_KEY ?? ""; // must match your FastAPI key

function resp(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export async function POST(req) {
  try {
    if (!BACKEND_URL) return resp(500, { error: "BACKEND_URL not set" });

    // Expect multipart/form-data with a "file" field
    const inForm = await req.formData().catch(() => null);
    if (!inForm) return resp(400, { error: "Invalid multipart form data" });

    const file = inForm.get("file");
    if (!file || typeof file === "string") {
      return resp(400, { error: "Missing 'file' in form data" });
    }

    // Rebuild form for the backend (preserve filename & type)
    const outForm = new FormData();
    outForm.append("file", file, file.name || "image.webp");

    // Proxy to FastAPI
    const r = await fetch(`${BACKEND_URL}/max_analyze`, {
      method: "POST",
      headers: {
        "x-vyzen-key": VYZEN_KEY,
        // do NOT set content-type manually; let fetch set the multipart boundary
      },
      body: outForm,
      cache: "no-store",
    });

    const txt = await r.text();
    let data;
    try {
      data = JSON.parse(txt);
    } catch {
      return resp(502, {
        error: "Backend returned non-JSON",
        detail: txt.slice(0, 600),
      });
    }

    if (!r.ok) {
      return resp(r.status, {
        error: data.detail || "Backend error",
        detail: data,
      });
    }

    // Pass through the MAX payload as-is
    return resp(200, data);
  } catch (e) {
    return resp(500, { error: String(e.message || e) });
  }
}
