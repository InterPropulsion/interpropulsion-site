import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function getPaper(slug) {
  return prisma.paper.findUnique({
    where: { slug },
    include: { author: { select: { name: true, email: true } } },
  });
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const paper = await getPaper(slug);
  if (!paper) return { title: "Paper not found — InterPropulsion" };
  return {
    title: `${paper.title} — InterPropulsion Papers`,
    description: paper.summary,
  };
}

export default async function PaperPage({ params }) {
  const { slug } = await params;
  const paper = await getPaper(slug);
  if (!paper) notFound();

  return (
    <main className="wrap">
      <div className="topbar">
        <Link href="/papers" className="back">← Papers</Link>
      </div>

      <article className="paper">
        <h1>{paper.title}</h1>
        <div className="meta">
          <span>{paper.author?.name || paper.author?.email || "Anonymous"}</span>
          <span className="dot">•</span>
          <span>{new Date(paper.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}</span>
        </div>
        <p className="summary">{paper.summary}</p>
        <div className="content">{paper.content}</div>
      </article>

      <footer className="footer">© {new Date().getFullYear()} InterPropulsion</footer>

      <style>{`
        .wrap {
          min-height: 100svh;
          background: #0b0b0b;
          color: #f5f5f5;
          font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
          display: flex;
          flex-direction: column;
        }
        .topbar {
          padding: 20px 24px;
          border-bottom: 1px solid #141414;
        }
        .back {
          color: #bdbdbd;
          text-decoration: none;
          font-weight: 600;
          font-size: 14px;
        }
        .back:hover { color: #f5f5f5; }
        .paper {
          max-width: 720px;
          width: 100%;
          margin: 0 auto;
          padding: 56px 24px 80px;
          flex: 1;
        }
        .paper h1 {
          font-size: clamp(28px, 4vw, 40px);
          font-weight: 800;
          letter-spacing: -0.5px;
          margin: 0 0 14px;
          line-height: 1.2;
        }
        .meta {
          font-size: 13px;
          color: #8a8a8a;
          margin-bottom: 24px;
        }
        .dot { margin: 0 8px; }
        .summary {
          font-size: 17px;
          color: #c8c8c8;
          line-height: 1.6;
          border-left: 3px solid #2a2a2a;
          padding-left: 16px;
          margin: 0 0 32px;
        }
        .content {
          font-size: 16px;
          line-height: 1.8;
          color: #eaeaea;
          white-space: pre-wrap;
        }
        .footer {
          border-top: 1px solid #141414;
          padding: 28px 20px;
          text-align: center;
          color: #a9a9a9;
        }
      `}</style>
    </main>
  );
}
