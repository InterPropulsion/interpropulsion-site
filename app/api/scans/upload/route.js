// app/api/scans/upload/route.js
import { put } from "@vercel/blob";

export const runtime = "nodejs";       // must be Node, not Edge
export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") {
      return new Response(JSON.stringify({ error: "Missing file" }), { status: 400 });
    }

    const filename = `vyzen/${Date.now()}-${file.name || "image.webp"}`;

    // Upload to Vercel Blob Storage (auto-public)
    const blob = await put(filename, file, { access: "public" });

    return new Response(JSON.stringify({ url: blob.url }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e?.message || e) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
