// app/api/analyze/route.js
export const runtime = "nodejs";
import { NextResponse } from "next/server";

export async function POST(req) {
  const BACKEND_URL = process.env.VYZEN_BACKEND_URL;
  const VYZEN_KEY   = process.env.VYZEN_BACKEND_KEY || "";
  if (!BACKEND_URL) {
    return NextResponse.json({ detail: "VYZEN_BACKEND_URL missing" }, { status: 500 });
  }

  try {
    const inForm = await req.formData();
    const file = inForm.get("file");
    if (!file || typeof file === "string") {
      return NextResponse.json({ detail: "file missing" }, { status: 400 });
    }

    const outForm = new FormData();
    outForm.append("file", file, file.name || "upload");

    // Add a timeout so Node doesn't throw a generic "fetch failed"
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 15000);

    let r;
    try {
      r = await fetch(`${BACKEND_URL}/analyze`, {
        method: "POST",
        headers: { "x-vyzen-key": VYZEN_KEY },
        body: outForm,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(t);
    }

    const text = await r.text();
    // Useful server-side log when debugging
    if (!r.ok) {
      console.error("Analyze proxy error:", r.status, text);
    }

    return new NextResponse(text, {
      status: r.status,
      headers: { "content-type": r.headers.get("content-type") || "application/json" },
    });
  } catch (e) {
    // This is where ECONNREFUSED, DNS, abort, etc. end up
    console.error("Analyze proxy exception:", e);
    const msg = (e && e.name === "AbortError")
      ? "Upstream timeout after 15s"
      : String(e);
    return NextResponse.json({ detail: msg }, { status: 502 });
  }
}
