"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function NewPaperPage() {
  const router = useRouter();
  const [session, setSession] = useState(undefined); // undefined = loading
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/auth/session", { cache: "no-store" });
        const j = await r.json();
        setSession(j?.user ? j : null);
      } catch {
        setSession(null);
      }
    })();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !content.trim()) {
      setError("Please fill in a title, summary, and the paper content.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/papers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, summary, content }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Failed to publish");
      router.push(`/papers/${data.paper.slug}`);
    } catch (err) {
      setError(String(err.message || err));
      setBusy(false);
    }
  }

  return (
    <main className="wrap">
      <div className="topbar">
        <Link href="/papers" className="back">← Papers</Link>
      </div>

      <div className="body">
        <h1>Publish a paper</h1>
        <p className="sub">
          Share a write-up on a drone or propulsion project you&apos;re working on
          — design notes, test results, build logs, or research.
        </p>

        {session === undefined && <p className="hint">Checking sign-in…</p>}

        {session === null && (
          <div className="signin-card">
            <p>You need to sign in to publish a paper.</p>
            <Link href="/api/auth/signin" className="signin-btn">Sign in</Link>
          </div>
        )}

        {session && (
          <form onSubmit={handleSubmit} className="form">
            <label>
              Title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Optimizing thrust-to-weight on a 5-inch quad"
                maxLength={200}
              />
            </label>

            <label>
              Summary
              <textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="A short 1-2 sentence summary shown in the papers list."
                maxLength={500}
                rows={2}
              />
            </label>

            <label>
              Content
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write the full paper here…"
                rows={16}
                className="content-area"
              />
            </label>

            {error && <p className="error">{error}</p>}

            <button type="submit" disabled={busy}>
              {busy ? "Publishing…" : "Publish"}
            </button>
          </form>
        )}
      </div>

      <style>{`
        .wrap {
          min-height: 100svh;
          background: #0b0b0b;
          color: #f5f5f5;
          font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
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
        .body {
          max-width: 680px;
          margin: 0 auto;
          padding: 48px 24px 100px;
        }
        h1 {
          font-size: clamp(28px, 4vw, 38px);
          font-weight: 800;
          letter-spacing: -0.5px;
          margin: 0 0 12px;
        }
        .sub {
          color: #c8c8c8;
          font-size: 15px;
          line-height: 1.6;
          margin: 0 0 32px;
        }
        .hint { color: #9aa0a6; }
        .signin-card {
          border: 1px solid #1b1b1b;
          border-radius: 14px;
          background: rgba(0, 0, 0, 0.35);
          padding: 24px;
          text-align: center;
        }
        .signin-card p { margin: 0 0 16px; color: #c8c8c8; }
        .signin-btn {
          display: inline-block;
          background: #ffffff;
          color: #000000;
          padding: 10px 18px;
          border-radius: 999px;
          font-weight: 700;
          text-decoration: none;
        }
        .form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        label {
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 13px;
          color: #9aa0a6;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.4px;
        }
        input, textarea {
          background: #0f0f10;
          border: 1px solid #222;
          border-radius: 10px;
          padding: 12px 14px;
          color: #f5f5f5;
          font-size: 15px;
          font-family: inherit;
          resize: vertical;
        }
        .content-area { line-height: 1.6; }
        input:focus, textarea:focus {
          outline: none;
          border-color: #3a3a3a;
        }
        .error {
          color: #f66;
          font-size: 14px;
          margin: 0;
        }
        button {
          align-self: flex-start;
          background: #ffffff;
          color: #000000;
          border: none;
          padding: 12px 24px;
          border-radius: 999px;
          font-weight: 700;
          font-size: 15px;
          cursor: pointer;
        }
        button:disabled { opacity: 0.6; cursor: not-allowed; }
      `}</style>
    </main>
  );
}
