import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(req) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { imageUrl, caption, lat, lon, title } = await req.json();
    if (!imageUrl || !caption) return NextResponse.json({ error: "Missing data" }, { status: 400 });

    // ensure user exists (NextAuth adapter already created it)
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 401 });

    const scan = await prisma.scan.create({
      data: {
        userId: user.id,
        imageUrl,
        caption,
        title: (title || "My Scene").slice(0, 64),
        lat: lat ?? null,
        lon: lon ?? null
      }
    });
    return NextResponse.json({ ok: true, scan });
  } catch (e) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
