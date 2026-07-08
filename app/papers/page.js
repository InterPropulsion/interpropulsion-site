import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Papers — InterPropulsion",
  description: "Write-ups and papers on drone and propulsion projects, published by the InterPropulsion community.",
};

async function getPapers() {
  return prisma.paper.findMany({
    orderBy: { createdAt: "desc" },
    include: { author: { select: { name: true, email: true } } },
  });
}

export default async function PapersPage() {
  const papers = await getPapers();

  return (
    <main className="wrap">
      <div className="topbar">
        <Link href="/" className="back">← InterPropulsion</Link>
        <Link href="/papers/new" className="publish">Publish a paper</Link>
      </div>

      <section className="hero">
        <h1>Papers</h1>
        <p>
          Write-ups from builders working on drones and propulsion — flight
          controllers, propulsion systems, autonomy, and everything in
          between. Published by the community.
        </p>
      </section>

      {papers.length === 0 ? (
        <div className="empty">
          <p>No papers yet.</p>
          <Link href="/papers/new" className="publish-inline">Be the first to publish one →</Link>
        </div>
      ) : (
        <section className="list">
          {papers.map((p) => (
            <Link key={p.id} href={`/papers/${p.slug}`} className="paper-card">
              <h2>{p.title}</h2>
              <p className="summary">{p.summary}</p>
              <div className="meta">
                <span>{p.author?.name || p.author?.email || "Anonymous"}</span>
                <span className="dot">•</span>
                <span>{new Date(p.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</span>
              </div>
            </Link>
          ))}
        </section>
      )}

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
          display: flex;
          align-items: center;
          justify-content: space-between;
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
        .publish {
          background: #ffffff;
          color: #000000;
          padding: 9px 16px;
          border-radius: 999px;
          font-weight: 700;
          font-size: 14px;
          text-decoration: none;
        }
        .publish:hover { opacity: 0.9; }
        .hero {
          max-width: 720px;
          margin: 56px auto 40px;
          padding: 0 24px;
          text-align: center;
        }
        .hero h1 {
          font-size: clamp(32px, 5vw, 48px);
          font-weight: 800;
          letter-spacing: -0.5px;
          margin: 0 0 14px;
        }
        .hero p {
          color: #c8c8c8;
          font-size: 16px;
          line-height: 1.6;
          margin: 0;
        }
        .list {
          max-width: 760px;
          width: 100%;
          margin: 0 auto;
          padding: 0 24px 80px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .paper-card {
          border: 1px solid #1b1b1b;
          border-radius: 14px;
          background: rgba(0, 0, 0, 0.35);
          padding: 22px 22px;
          text-decoration: none;
          color: #eaeaea;
          transition: border-color 0.18s ease, transform 0.12s ease;
          display: block;
        }
        .paper-card:hover { border-color: #2a2a2a; transform: translateY(-1px); }
        .paper-card h2 {
          margin: 0 0 8px;
          font-size: 20px;
          font-weight: 700;
          letter-spacing: 0.1px;
        }
        .summary {
          margin: 0 0 12px;
          color: #bdbdbd;
          font-size: 14px;
          line-height: 1.6;
        }
        .meta {
          font-size: 12px;
          color: #8a8a8a;
        }
        .dot { margin: 0 8px; }
        .empty {
          text-align: center;
          color: #9aa0a6;
          padding: 40px 24px 80px;
        }
        .publish-inline {
          color: #8ab4f8;
          text-decoration: underline;
        }
        .footer {
          border-top: 1px solid #141414;
          padding: 28px 20px;
          text-align: center;
          color: #a9a9a9;
          margin-top: auto;
        }
      `}</style>
    </main>
  );
}
