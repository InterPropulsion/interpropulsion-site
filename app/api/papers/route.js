import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export const dynamic = "force-dynamic";

function slugify(title) {
  return (title || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "paper";
}

export async function GET() {
  const papers = await prisma.paper.findMany({
    orderBy: { createdAt: "desc" },
    include: { author: { select: { name: true, email: true } } },
  });
  return NextResponse.json({ papers });
}

export async function POST(req) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { title, summary, content } = await req.json();
  if (!title?.trim() || !summary?.trim() || !content?.trim()) {
    return NextResponse.json({ error: "Missing title, summary, or content" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const base = slugify(title);
  let slug = base;
  let n = 1;
  while (await prisma.paper.findUnique({ where: { slug } })) {
    slug = `${base}-${++n}`;
  }

  const paper = await prisma.paper.create({
    data: {
      slug,
      title: title.trim().slice(0, 200),
      summary: summary.trim().slice(0, 500),
      content: content.trim(),
      authorId: user.id,
    },
  });

  return NextResponse.json({ ok: true, paper });
}
