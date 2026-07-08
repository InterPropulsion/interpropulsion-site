import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const { slug } = await params;
  const paper = await prisma.paper.findUnique({
    where: { slug },
    include: { author: { select: { name: true, email: true } } },
  });
  if (!paper) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ paper });
}
