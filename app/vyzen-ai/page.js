"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";

/* ---------- TTS (multi-language) ---------- */
function useTTS() {
  const synthRef = React.useRef(null);
  const [voices, setVoices] = React.useState([]);

  React.useEffect(() => {
    synthRef.current = window.speechSynthesis;
    const load = () => {
      const v = window.speechSynthesis?.getVoices?.() || [];
      setVoices(v);
    };
    load();
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, []);

  function pickVoice(langStartsWith /* e.g. "en", "hi-IN" */) {
    const q = (v) => String(v.lang || "").toLowerCase().startsWith(langStartsWith.toLowerCase());
    return (
      voices.find(q) ||
      // a couple of useful fallbacks
      voices.find(v => /en/i.test(v.lang)) ||
      voices[0] ||
      null
    );
  }

  function speak(text, { lang = "en-US", rate = 1.0, pitch = 1.0 } = {}) {
    if (!text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.lang = lang;
    u.rate = rate;
    u.pitch = pitch;
    window.speechSynthesis.speak(u);
  }

  return { speak, voices };
}


/* ---------- helpers ---------- */
async function downscaleToWebP(file, maxSide = 1024, quality = 0.82) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise(res => canvas.toBlob(res, "image/webp", quality));
  return new File([blob], (file.name || "image") + ".webp", { type: "image/webp" });
}

function parseTasks(taskText) {
  return (taskText || "")
    .split(/\r?\n+/)
    .map(s => s.replace(/^\s*(?:[-*•]|\d+[.)-])\s*/, "").trim())
    .filter(Boolean);
}

/* ---------- health ---------- */
function useBackendHealth() {
  const [state, setState] = useState({ ok: false, loading: true });
  useEffect(() => {
    let active = true;
    const ping = async () => {
      try {
        const r = await fetch("/api/health", { cache: "no-store" });
        const j = await r.json();
        active && setState({ ok: !!j.ok, loading: false });
      } catch {
        active && setState({ ok: false, loading: false });
      }
    };
    ping();
    const id = setInterval(ping, 8000);
    return () => { active = false; clearInterval(id); };
  }, []);
  return state;
}
function OnlineBadge() {
  const { ok, loading } = useBackendHealth();
  const label = loading ? "Checking…" : ok ? "Online" : "Offline";
  const bg = loading ? "#777" : ok ? "#1db954" : "#e53935";
  return (
    <span style={{
      display:"inline-block", marginTop:8, padding:"4px 10px",
      borderRadius:999, fontSize:12, background:bg, color:"#fff"
    }}>{label}</span>
  );
}

/* ---------- starfield ---------- */
function Starfield({ count = 150, speed = 0.05 }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, ctx = c.getContext("2d", { alpha: true });
    let w, h, raf;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      c.width = Math.floor(w * dpr); c.height = Math.floor(h * dpr);
      c.style.width = w + "px"; c.style.height = h + "px";
      ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    resize(); window.addEventListener("resize", resize);
    const stars = Array.from({ length: count }, () => ({
      x: Math.random()*w, y: Math.random()*h,
      z: Math.random()*1+0.2, r: Math.random()*1.2+0.2, tw: Math.random()*Math.PI*2
    }));
    const draw = () => {
      ctx.clearRect(0,0,w,h);
      for (const s of stars) {
        s.tw += 0.02 + s.z*0.01;
        ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(s.tw));
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,Math.PI*2); ctx.fill();
        s.x -= speed + s.z*0.6;
        if (s.x < -2) { s.x = w + Math.random()*50; s.y = Math.random()*h; s.z = Math.random()*1+0.2; s.r = Math.random()*1.2+0.2; }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [count, speed]);
  return (
    <canvas ref={ref} style={{
      position:"fixed", inset:0, zIndex:0, pointerEvents:"none",
      background:"radial-gradient(1200px 800px at 50% -200px, rgba(26,115,232,0.08), transparent)"
    }}/>
  );
}

// at the top of the component:
const { speak } = useTTS();
const [hiCaption, setHiCaption] = useState("");
const [translating, setTranslating] = useState(false);

async function handleSpeakEnglish() {
  if (!caption) return;
  speak(caption, { lang: "en-US", rate: 0.98, pitch: 1.0 });
}

async function handleTranslateAndSpeakHindi() {
  if (!caption) return;
  setTranslating(true);
  try {
    const r = await fetch("/api/translate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: caption, target: "hi" }),
    });
    const j = await r.json();
    const out = j?.translated || caption;   // fallback
    setHiCaption(out);
    // speak in Hindi
    speak(out, { lang: "hi-IN", rate: 1.0, pitch: 1.0 });
  } catch (e) {
    // fallback: just speak English if translation failed
    speak(caption, { lang: "en-US" });
  } finally {
    setTranslating(false);
  }
}

/* ---------- top right auth ---------- */
function TopRightAuth() {
  const [session, setSession] = React.useState(null);

  React.useEffect(() => {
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

  if (!session) {
    return (
      <Link
        href="/api/auth/signin"  // NextAuth will show Google as a provider
        style={{
          position: "fixed",
          top: 12,
          right: 16,
          zIndex: 20,
          background: "#ffffffff",
          color: "#000000ff",
          padding: "8px 12px",
          borderRadius: 999,
          fontWeight: 600,
          border: "1px solid #2a2f36",
        }}
      >
        Login
      </Link>
    );
  }

  return (
    <div
      style={{
        position: "fixed",
        top: 12,
        right: 16,
        zIndex: 20,
        display: "flex",
        alignItems: "center",
        gap: 10,
      }}
    >
      <Link
        href="/vyzen-ai/feed"
        style={{
          background: "#0b0d10",
          color: "#fff",
          padding: "8px 12px",
          borderRadius: 10,
          border: "1px solid #2a2f36",
          fontWeight: 600,
        }}
      >
        My Feed
      </Link>

      <form method="post" action="/api/auth/signout">
        <button
          style={{
            background: "#111",
            color: "#fff",
            padding: "8px 12px",
            borderRadius: 10,
            border: "1px solid #2a2f36",
          }}
        >
          Sign out
        </button>
      </form>
    </div>
  );
}

/* ---------- brand bar ---------- */
function TopBrandBar({ loadingActive, heightPx = 70 }) {
  return (
    <div style={{
      position:"fixed", top:0, left:0, right:0, height:`${heightPx}px`,
      display:"flex", alignItems:"center", justifyContent:"center",
      zIndex:10,
      background:"linear-gradient(90deg,#0A0F14 0%,#0D1117 30%,#0D1117 70%,#0A0F14 100%)",
      borderBottom:"1px solid rgba(255,255,255,0.06)", boxShadow:"0 12px 40px rgba(0,0,0,0.45)"
    }}>
      <div style={{
        position:"absolute", top:3, left:0, right:0, height:3,
        background:"linear-gradient(90deg,#1a73e8 0%,#3aaaff 35%,#1a73e8 65%,#3aaaff 100%)",
        opacity: loadingActive ? 0.25 : 0.9,
        transition:"opacity 200ms ease"
      }}/>
      <div style={{ display:"flex", alignItems:"baseline", gap:4, padding:"0 16px" }}>
        <Image
          src="/brand/vyzen-ai-logo.png"
          alt="Vyzen Ai"
          width={260}
          height={80}
          priority
          style={{ height:"auto", filter:"drop-shadow(0 6px 18px rgba(0,0,0,0.45))" }}
        />
      </div>
    </div>
  );
}

/* ---------- loading bar (below Analyze) with % + rotating status + green flash ---------- */
function InlineLoadingBar({ active }) {
  const [progress, setProgress] = React.useState(0);
  const [messageIndex, setMessageIndex] = React.useState(0);
  const [showBar, setShowBar] = React.useState(false);
  const [doneFlash, setDoneFlash] = React.useState(false);

  const stages = [
    "Analyzing image…",
    "Detecting objects…",
    "Reading text regions…",
    "Estimating depth…",
    "Composing caption…"
  ];

  useEffect(() => {
    if (active) {
      setShowBar(true);
      setDoneFlash(false);
      setProgress(0);
      setMessageIndex(0);
    } else if (showBar) {
      setProgress(100);
      setDoneFlash(true);
      const t = setTimeout(() => {
        setShowBar(false);
        setDoneFlash(false);
        setProgress(0);
        setMessageIndex(0);
      }, 900);
      return () => clearTimeout(t);
    }
  }, [active, showBar]);

  useEffect(() => {
    if (!active) return;
    const tick = setInterval(() => {
      setProgress(p => {
        if (p >= 99) return 99;
        const delta = p < 50 ? 6 : p < 80 ? 3 : 1;
        return Math.min(p + delta, 99);
      });
    }, 200);
    const rotate = setInterval(() => {
      setMessageIndex(i => (i + 1) % stages.length);
    }, 1800);
    return () => { clearInterval(tick); clearInterval(rotate); };
  }, [active]);

  if (!showBar) return null;

  const label = doneFlash ? "✅ Done" : `${stages[messageIndex]}  ${Math.round(progress)}%`;
  const barColor = doneFlash
    ? "linear-gradient(90deg, #16a34a, #34d399)"
    : "linear-gradient(90deg, #1a73e8, #3aaaff)";

  return (
    <div style={{ margin: "22px auto 0", textAlign: "center" }}>
      <div
        style={{
          color: doneFlash ? "#8ef1b6" : "#9aa0a6",
          fontSize: 13,
          fontFamily: "monospace",
          marginBottom: 4,
          letterSpacing: 0.3,
          transition: "color 200ms ease",
        }}
      >
        {label}
      </div>
      <div
        style={{
          height: 6,
          maxWidth: 720,
          margin: "0 auto",
          background: "#1a1a1a",
          borderRadius: 10,
          overflow: "hidden",
          transition: "opacity 0.25s ease",
        }}
      >
        <div
          style={{
            width: `${progress}%`,
            height: "100%",
            background: barColor,
            transition: "width 180ms ease",
            boxShadow: doneFlash
              ? "0 0 10px rgba(52, 211, 153, 0.6)"
              : "0 0 8px rgba(26,115,232,0.6)"
          }}
        />
      </div>
    </div>
  );
}

/* ---------- Vyzen Chat ---------- */
const VyzenChat = React.forwardRef(function VyzenChat(_props, ref) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! I’m Vyzen. How can I help today?" }
  ]);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, open]);

  async function sendMessages(next) {
    setBusy(true);
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next })
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Chat error");
      setMessages(m => [...m, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setMessages(m => [...m, { role: "assistant", content: `(error) ${String(err.message || err)}` }]);
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e) {
    e?.preventDefault?.();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    const next = [...messages, { role: "user", content: text }];
    setMessages(next);
    await sendMessages(next);
  }

  React.useImperativeHandle(ref, () => ({
    async openWithPrompt(prompt) {
      setOpen(true);
      const text = prompt.trim();
      if (!text) return;
      const next = [...messages, { role: "user", content: text }];
      setMessages(next);
      await sendMessages(next);
    }
  }));

  return (
    <>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          position: "fixed", right: 20, bottom: 20, zIndex: 50,
          background: "#1a73e8", color: "#fff", border: "none",
          borderRadius: 999, padding: "12px 16px",
          boxShadow: "0 8px 24px rgba(0,0,0,0.35)", fontWeight: 600, cursor: "pointer"
        }}
      >
        {open ? "Close Vyzen" : "Chat with Vyzen"}
      </button>

      {open && (
        <div
          style={{
            position: "fixed", right: 20, bottom: 80, zIndex: 40,
            width: 360, maxHeight: "70vh",
            display: "flex", flexDirection: "column",
            background: "#0d0f12", border: "1px solid #1f2937",
            borderRadius: 14, overflow: "hidden",
            boxShadow: "0 16px 48px rgba(0,0,0,0.45)"
          }}
        >
          <div style={{ padding: "12px 14px", borderBottom: "1px solid #1f2937", display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 10, height: 10, background: "#22c55e", borderRadius: 999 }} />
            <div style={{ fontWeight: 700 }}>Vyzen Assistant</div>
            <div style={{ marginLeft: "auto", opacity: 0.7, fontSize: 12 }}>Llama 3.1</div>
          </div>

          <div style={{ padding: 12, overflowY: "auto", flex: 1 }}>
            {messages.map((m, i) => (
              <div key={i} style={{ margin: "8px 0", display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                <div
                  style={{
                    maxWidth: "80%", whiteSpace: "pre-wrap",
                    background: m.role === "user" ? "#1f2937" : "#111827",
                    border: "1px solid #2a2f36", borderRadius: 12,
                    padding: "8px 10px", color: "#e5e7eb", fontSize: 14
                  }}
                >
                  {m.content}
                </div>
              </div>
            ))}
            <div ref={endRef} />
            {busy && (
              <div style={{ margin: "8px 0", display: "flex" }}>
                <div style={{ background: "#111827", border: "1px solid #2a2f36", borderRadius: 12, padding: "8px 10px", color: "#9ca3af", fontSize: 14 }}>
                  Thinking…
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, padding: 10, borderTop: "1px solid #1f2937" }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask Vyzen anything…"
              style={{
                flex: 1, background: "#0b0d10", border: "1px solid #2a2f36",
                color: "#e5e7eb", borderRadius: 10, padding: "10px 12px", outline: "none"
              }}
            />
            <button
              type="submit" disabled={busy || !input.trim()}
              style={{
                background: busy ? "#334155" : "#1a73e8",
                color: "#fff", border: "none", borderRadius: 10,
                padding: "10px 14px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer"
              }}
            >
              Send
            </button>
          </form>
        </div>
      )}
    </>
  );
});

/* ---------- Page ---------- */
export default function VyzenAI() {
  const [caption, setCaption] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [task, setTask] = useState("");
  const [taskLoading, setTaskLoading] = useState(false);
  const [maxPayload, setMaxPayload] = useState(null);

  const chatRef = useRef(null);
  const { speak } = useTTS({ rate: 0.92, pitch: 0.75, voiceQuery: /baritone|male|en.*us/i });

  useEffect(() => { speak("Hello user, select an image you want to know about."); }, [speak]);
  useEffect(() => { if (caption) speak(caption); }, [caption, speak]);
  useEffect(() => { if (task) speak(task); }, [task, speak]);

  function onFileChange(e) {
    setFile(e.target.files?.[0] || null);
    setCaption(""); setTask(""); setError(""); setMaxPayload(null);
  }

  async function handleAnalyze() {
    if (!file) return alert("Pick an image first.");
    setLoading(true);
    setError("");
    setCaption("");
    setTask("");
    setMaxPayload(null);

    try {
      const fd = new FormData();
      const small = await downscaleToWebP(file, 1024, 0.82);
      fd.append("file", small);

      const res = await fetch("/api/max-analyze", { method: "POST", body: fd });
      const text = await res.text();
      const data = JSON.parse(text);
      if (!res.ok) throw new Error(data.detail || "Server error");

      // single caption    backend (safe caption)
      setCaption(data.caption || "(no caption)");
      setTask((data.affordances || []).map((a, i) => `${i + 1}. ${a}`).join("\n"));
      setMaxPayload(data);

      // --- persist this scan if logged in (best-effort) ---
      try {
        // 1) upload webp to get URL
        const fd2 = new FormData();
        fd2.append("file", small, small.name || "image.webp");
        const u = await fetch("/api/scans/upload", { method: "POST", body: fd2 });
        const uj = await u.json();
        if (u.ok && uj.url) {
          // 2) generate a short title via ollama
          const gt = await fetch("/api/scans/gen-title", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ caption: data.caption || "" })
          });
          const gjson = await gt.json();
          const title = gjson?.title || "My Scene";

          // (optional) grab location
          let lat = null, lon = null;
          try {
            await new Promise((res) => {
              navigator.geolocation?.getCurrentPosition(
                p => { lat = p.coords.latitude; lon = p.coords.longitude; res(); },
                () => res(),
                { maximumAge: 60_000, timeout: 1500 }
              );
            });
          } catch {}

          // 3) save record
          await fetch("/api/scans/create", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ imageUrl: uj.url, caption: data.caption || "", title, lat, lon })
          });
        }
      } catch {}
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateTask() {
    if (!caption) return;
    setTaskLoading(true); setTask("");
    try {
      const r = await fetch("/api/generate-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Task gen failed");
      setTask(j.task);
    } catch (e) { setTask(`(error) ${String(e.message || e)}`); }
    finally { setTaskLoading(false); }
  }

  function handleTaskClick(item) {
    if (!chatRef.current) return;
    const prompt = `Help me accomplish this step end-to-end:\n\n"${item}"\n\nAsk me the minimal questions you need, then give step-by-step actions.`;
    chatRef.current.openWithPrompt(prompt);
  }

  const loadingActive = loading || taskLoading;
  const BRAND_BAR_H = 70; // adjust header height here

  return (
    <main style={{
      minHeight:"100vh", background:"#050505", color:"#f5f5f5",
      fontFamily:"system-ui, sans-serif", textAlign:"center",
      paddingTop: BRAND_BAR_H + 20, position:"relative", zIndex:1
    }}>
      <TopBrandBar loadingActive={loadingActive} heightPx={BRAND_BAR_H} />
      <TopRightAuth />
      <Starfield count={240} speed={0.4} />

      <OnlineBadge />
      <p style={{ color:"#aaa", marginBottom:10 }}>
        Visualize your image — Load your file to get the textual meaning.
      </p>

      <div style={{ marginTop:20 }}>
        <input type="file" accept="image/*" onChange={onFileChange} style={{ marginTop:16 }} />
      </div>

      {/* inline My Feed shortcut (always visible; optional to hide for signed-out) */}
      <a
        href="/vyzen-ai/feed"
        style={{
          marginRight:8, padding:"10px 14px", background:"#0b0d10", color:"#fff",
          border:"1px solid #333", borderRadius:8, display:"inline-block"
        }}
      >
        My Feed
      </a>

      {/* Analyze button */}
      <button
        onClick={handleAnalyze}
        disabled={loading || !file}
        style={{
          marginTop: 16,
          padding: "12px 20px",
          background: "#0b0d10",
          color: "#fff",
          border: "1px solid #333",
          borderRadius: 10,
          cursor: loading ? "not-allowed" : "pointer",
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          fontWeight: 600,
          letterSpacing: 0.3,
        }}
      >
        {loading && (
          <span
            style={{
              width: 16,
              height: 16,
              borderRadius: "50%",
              border: "2px solid rgba(255,255,255,0.3)",
              borderTopColor: "#fff",
              display: "inline-block",
              animation: "vyzen-spin 0.8s linear infinite",
            }}
          />
        )}
        {loading ? "Analyzing..." : "Analyze Image"}
      </button>

      {/* Progress bar appears just below the Analyze button */}
      <InlineLoadingBar active={loadingActive} />

      {/* caption card */}
      {caption && (
  <div
    key={caption}
    style={{
      marginTop: 40,
      padding: 24,
      background: "#0f0f10",
      border: "1px solid #222",
      borderRadius: 10,
      maxWidth: 720,
      marginLeft: "auto",
      marginRight: "auto",
      textAlign: "center",
      animation: "vyzen-fade-in 420ms ease-out both"
    }}
  >
    <div style={{ color: "#9aa0a6", fontSize: 12, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>
      Caption
    </div>

    {/* English caption row + speaker */}
    <div style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "center" }}>
      <div style={{ fontSize: 18, lineHeight: 1.8, fontWeight: 500, color: "#f5f5f5" }}>
        {caption}
      </div>
      <button
        onClick={handleSpeakEnglish}
        title="Speak (English)"
        style={{
          all: "unset",
          cursor: "pointer",
          padding: "6px 8px",
          borderRadius: 8,
          border: "1px solid #2a2a2a",
          color: "#8ab4f8"
        }}
      >
        🔊
      </button>
    </div>

    {/* Hindi actions */}
    <div style={{ marginTop: 10 }}>
      <button
        onClick={handleTranslateAndSpeakHindi}
        disabled={translating}
        style={{
          background: "#0b0d10",
          color: "#fff",
          border: "1px solid #2a2a2a",
          borderRadius: 8,
          padding: "6px 10px",
          cursor: translating ? "not-allowed" : "pointer",
          fontSize: 14
        }}
      >
        {translating ? "Translating…" : "🇮🇳 Speak Hindi"}
      </button>
    </div>

    {/* Show Hindi text once ready */}
    {hiCaption && (
      <div
        style={{
          marginTop: 12,
          fontSize: 16,
          lineHeight: 1.7,
          color: "#d7ffd7"
        }}
      >
        {hiCaption}
      </div>
    )}
  </div>
)}

        </>
      )}

      {error && <p style={{ color:"#f66", marginTop:12 }}>{error}</p>}

      {/* Chat (for Suggested actions) */}
      <VyzenChat ref={chatRef} />

      <style jsx global>{`
        @keyframes vyzen-fade-in { from { opacity:0; transform: translateY(6px); } to { opacity:1; transform:none; } }
        @keyframes vyzen-spin { to { transform: rotate(360deg); } }
      `}</style>
    </main>
  );
}
