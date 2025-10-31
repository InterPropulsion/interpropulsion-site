export const runtime = "nodejs";
import { NextResponse } from "next/server";

const BACKEND = (process.env.VYZEN_BACKEND_URL || "").replace(/\/$/, "");
const API_KEY = process.env.VYZEN_BACKEND_KEY || "";

export async function GET() {
  try {
    const r = await fetch(`${BACKEND}/health`, { cache: "no-store" });
    const j = await r.json();
    return NextResponse.json(j, { status: r.status });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
