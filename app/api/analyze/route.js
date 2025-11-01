export const dynamic = "force-dynamic";
const BACKEND_URL = "https://backendtask.ngrok.app";
const VYZEN_KEY = process.env.VYZEN_BACKEND_KEY ?? "";

export async function POST(req) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file) return new Response(JSON.stringify({detail:"file required"}), { status: 400 });

    const out = new FormData();
    out.set("file", file);

    const r = await fetch(`${BACKEND_URL}/analyze`, {
      method: "POST",
      headers: { "x-vyzen-key": VYZEN_KEY },
      body: out,
    });

    const txt = await r.text();
    return new Response(txt, {
      status: r.status,
      headers: { "content-type": r.headers.get("content-type") || "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ detail: String(e.message || e) }), { status: 500 });
  }
}
