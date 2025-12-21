import { NextResponse } from "next/server";

const OLLAMA_LOCAL = process.env.OLLAMA_LOCAL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3.1";

export const runtime = "nodejs"; // ensure edge doesn't block fetch to localhost

export async function POST(req) {
  try {
    const { text, target = "hi" } = await req.json();

    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Missing text" }, { status: 400 });
    }

    // Simple prompt for reliable short-form translation
    const prompt = `Translate the following text to ${target === "hi" ? "Hindi (Devanagari)" : "the target language"}.
Return only the translation without quotes or any extra commentary.

Text:
${text}`;

    let translated = "";

    try {
      const r = await fetch(`${OLLAMA_LOCAL}/api/generate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: OLLAMA_MODEL,
          prompt,
          stream: false,
          options: { temperature: 0.2, top_p: 0.9, num_predict: 300 }
        })
      });
      if (r.ok) {
        const j = await r.json();
        translated = (j?.response || "").trim();
      }
    } catch {
      // swallow — fallback below
    }

    if (!translated) translated = text; // graceful fallback
    return NextResponse.json({ translated });
  } catch (e) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
