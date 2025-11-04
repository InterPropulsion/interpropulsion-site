import { NextResponse } from "next/server";

const OLLAMA = (process.env.OLLAMA_LOCAL || "http://127.0.0.1:11434").replace(/\/+$/, "");

export async function POST(req) {
  try {
    const { caption } = await req.json();
    if (!caption) return NextResponse.json({ error: "Missing caption" }, { status: 400 });

    const prompt =
`You will read an image caption and output a very short 2-3 word title.
Keep it neutral, concrete (e.g., "Study Desk", "Coding Setup", "Kitchen Counter").
Caption: """${caption}"""
Return ONLY the title.`;

    const r = await fetch(`${OLLAMA}/api/generate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: "llama3.1", prompt, stream: false, options: { temperature: 0.2, num_predict: 32 } })
    });
    const j = await r.json();
    const title = (j?.response || "").trim().replace(/(^["'\s]+|["'\s]+$)/g, "");
    return NextResponse.json({ title: title || "My Scene" });
  } catch (e) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
