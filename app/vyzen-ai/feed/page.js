export const dynamic = "force-dynamic";

async function getScans() {
  const r = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || ""}/api/scans/list`, { cache: "no-store" });
  // if NEXT_PUBLIC_APP_URL not set, just call relative:
  if (!r.ok) {
    const r2 = await fetch("/api/scans/list", { cache: "no-store" });
    return (await r2.json()).scans || [];
  }
  return (await r.json()).scans || [];
}

export default async function FeedPage() {
  const scans = await getScans();
  return (
    <main style={{ minHeight:"100vh", background:"#050505", color:"#f5f5f5", padding:"90px 16px" }}>
      <div style={{ maxWidth: 960, margin:"0 auto" }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>My Feed</h1>
        <p style={{ color:"#9aa0a6", marginBottom: 16 }}>Your past Vyzen analyses, newest first.</p>

        {scans.length === 0 && (
          <div style={{ color:"#aaa", marginTop: 20 }}>No items yet. Analyze an image to see it here.</div>
        )}

        <div style={{ display:"grid", gap: 20 }}>
          {scans.map(s => (
            <div key={s.id} style={{ border:"1px solid #222", borderRadius: 10, overflow:"hidden", background:"#0b0c10" }}>
              <div style={{ display:"flex", gap:16, padding: 12, alignItems:"flex-start" }}>
                <img
                  src={s.imageUrl}
                  alt={s.title}
                  style={{ width: 200, height: 140, objectFit:"cover", borderRadius: 8, border:"1px solid #111" }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 18 }}>{s.title || "My Scene"}</div>
                  <div style={{ color:"#9aa0a6", fontSize: 12, marginTop: 4 }}>
                    {new Date(s.createdAt).toLocaleString()} {(s.lat && s.lon) ? ` • (${s.lat.toFixed(3)}, ${s.lon.toFixed(3)})` : ""}
                  </div>

                  <div style={{ marginTop: 10, fontWeight: 600, color:"#9aa0a6" }}>Understanding</div>
                  <div style={{ marginTop: 6, lineHeight: 1.6 }}>{s.caption}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 24 }}>
          <a href="/vyzen-ai" style={{ color:"#8ab4f8", textDecoration:"underline" }}>← Back to Vyzen AI</a>
        </div>
      </div>
    </main>
  );
}
