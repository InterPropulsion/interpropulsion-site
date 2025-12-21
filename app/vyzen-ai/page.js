"use client";

import React, { useState, useEffect, useRef } from "react";

/* ---------- TTS ---------- */
function useTTS({ rate = 0.95, pitch = 0.8, voiceQuery = /male|en.*(us)?/i } = {}) {
  const synthRef = useRef(null);
  const [enabled, setEnabled] = useState(true);
  const [voice, setVoice] = useState(null);

  useEffect(() => {
    synthRef.current = window.speechSynthesis;
    const assign = () => {
      const voices = synthRef.current?.getVoices?.() || [];
      const v =
        voices.find(v => voiceQuery.test(`${v.name} ${v.lang}`)) ||
        voices.find(v => /en/i.test(v.lang)) ||
        voices[0] || null;
      setVoice(v);
    };
    assign();
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = assign;
  }, [voiceQuery]);

  const speak = React.useCallback((text) => {
    if (!enabled || !text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.rate = rate; u.pitch = pitch; u.volume = 1.0;
    window.speechSynthesis.speak(u);
  }, [enabled, rate, pitch, voice]);

  const stop = React.useCallback(() => {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }, []);

  return { enabled, setEnabled, speak, stop };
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
      display: "inline-block", marginTop: 8, padding: "4px 10px",
      borderRadius: 999, fontSize: 12, background: bg, color: "#fff"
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
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize(); window.addEventListener("resize", resize);
    const stars = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      z: Math.random() * 1 + 0.2, r: Math.random() * 1.2 + 0.2, tw: Math.random() * Math.PI * 2
    }));
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.tw += 0.02 + s.z * 0.01;
        ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(s.tw));
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        s.x -= speed + s.z * 0.6;
        if (s.x < -2) { s.x = w + Math.random() * 50; s.y = Math.random() * h; s.z = Math.random() * 1 + 0.2; s.r = Math.random() * 1.2 + 0.2; }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [count, speed]);
  return (
    <canvas ref={ref} style={{
      position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
      background: "radial-gradient(1200px 800px at 50% -200px, rgba(26,115,232,0.08), transparent)"
    }} />
  );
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
      <a
        href="/api/auth/signin"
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
          textDecoration: "none"
        }}
      >
        Login
      </a>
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
      <a
        href="/vyzen-ai/feed"
        style={{
          background: "#0b0d10",
          color: "#fff",
          padding: "8px 12px",
          borderRadius: 10,
          border: "1px solid #2a2f36",
          fontWeight: 600,
          textDecoration: "none"
        }}
      >
        My Feed
      </a>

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
      position: "fixed", top: 0, left: 0, right: 0, height: `${heightPx}px`,
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 10,
      background: "linear-gradient(90deg,#0A0F14 0%,#0D1117 30%,#0D1117 70%,#0A0F14 100%)",
      borderBottom: "1px solid rgba(255,255,255,0.06)", boxShadow: "0 12px 40px rgba(0,0,0,0.45)"
    }}>
      <div style={{
        position: "absolute", top: 3, left: 0, right: 0, height: 3,
        background: "linear-gradient(90deg,#1a73e8 0%,#3aaaff 35%,#1a73e8 65%,#3aaaff 100%)",
        opacity: loadingActive ? 0.25 : 0.9,
        transition: "opacity 200ms ease"
      }} />
      <div style={{ display: "flex", alignItems: "baseline", gap: 4, padding: "0 16px" }}>
        <img
          src="/brand/vyzen-ai-logo.png"
          alt="Vyzen Ai"
          width={260}
          height={80}
          style={{ height: "auto", filter: "drop-shadow(0 6px 18px rgba(0,0,0,0.45))" }}
        />
      </div>
    </div>
  );
}

/* ---------- loading bar ---------- */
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

/* ---------- Main App Component ---------- */
export default function App() {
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
    if (!file) return;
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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.detail || "Server error");

      setCaption(data.caption || "(no caption)");
      setTask((data.affordances || []).map((a, i) => `${i + 1}. ${a}`).join("\n"));
      setMaxPayload(data);

      // Best-effort persistence logic
      try {
        const fd2 = new FormData();
        fd2.append("file", small, small.name || "image.webp");
        const u = await fetch("/api/scans/upload", { method: "POST", body: fd2 });
        const uj = await u.json();
        if (u.ok && uj.url) {
          const gt = await fetch("/api/scans/gen-title", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ caption: data.caption || "" })
          });
          const gjson = await gt.json();
          const title = gjson?.title || "My Scene";
          await fetch("/api/scans/create", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ imageUrl: uj.url, caption: data.caption || "", title })
          });
        }
      } catch (err) { }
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
  const BRAND_BAR_H = 70;

  return (
    <main style={{
      minHeight: "100vh", background: "#050505", color: "#f5f5f5",
      fontFamily: "system-ui, sans-serif", textAlign: "center",
      paddingTop: BRAND_BAR_H + 20, position: "relative", zIndex: 1
    }}>
      <TopBrandBar loadingActive={loadingActive} heightPx={BRAND_BAR_H} />
      <TopRightAuth />
      <Starfield count={240} speed={0.4} />

      <OnlineBadge />
      <p style={{ color: "#aaa", marginBottom: 10, marginTop: 10 }}>
        Visualize your image — Load your file to get the textual meaning.
      </p>

      <div style={{ marginTop: 20 }}>
        <input type="file" accept="image/*" onChange={onFileChange} style={{ marginTop: 16 }} />
      </div>

      <div style={{ marginTop: 20, display: "flex", justifyContent: "center", gap: 8 }}>
        <a
          href="/vyzen-ai/feed"
          style={{
            padding: "10px 14px", background: "#0b0d10", color: "#fff",
            border: "1px solid #333", borderRadius: 8, textDecoration: "none",
            fontSize: 14, fontWeight: 600
          }}
        >
          My Feed
        </a>

        <button
          onClick={handleAnalyze}
          disabled={loading || !file}
          style={{
            padding: "10px 20px",
            background: "#1a73e8",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            cursor: loading ? "not-allowed" : "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontWeight: 600,
          }}
        >
          {loading ? "Analyzing..." : "Analyze Image"}
        </button>
      </div>

      <InlineLoadingBar active={loadingActive} />

      {caption && (
        <div style={{
          marginTop: 40, padding: 32, background: "#0f0f10", border: "1px solid #222",
          borderRadius: 16, maxWidth: 720, marginLeft: "auto", marginRight: "auto",
          textAlign: "center", animation: "vyzen-fade-in 420ms ease-out both",
          position: "relative", boxShadow: "0 20px 50px rgba(0,0,0,0.5)"
        }}>
          <div style={{ color: "#9aa0a6", fontSize: 12, marginBottom: 12, textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 600 }}>
            Vyzen Analysis
          </div>
          <div style={{ fontSize: 20, lineHeight: 1.7, fontWeight: 500, color: "#f5f5f5", marginBottom: 10 }}>
            {caption}
          </div>

          {/* Speaker Button */}
          <button
            onClick={() => speak(caption)}
            className="speaker-button"
            title="Repeat Analysis"
            style={{
              position: "absolute",
              bottom: 16,
              right: 16,
              background: "rgba(26,115,232,0.1)",
              border: "1px solid rgba(26,115,232,0.3)",
              color: "#1a73e8",
              width: 44,
              height: 44,
              borderRadius: "50%",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)"
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: 22, height: 22 }}>
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          </button>
        </div>
      )}

      {caption && (
        <>
          <button
            onClick={handleGenerateTask}
            disabled={taskLoading}
            style={{
              marginTop: 20, padding: "10px 18px", background: "#111", color: "#fff",
              border: "1px solid #2a2a2a", borderRadius: 8, cursor: taskLoading ? "not-allowed" : "pointer",
              fontWeight: 500
            }}
          >
            {taskLoading ? "Processing Tasks..." : "Generate Action Plan"}
          </button>

          {task && (
            <div style={{
              marginTop: 20, padding: 24, background: "#0b0c10", border: "1px dashed #2b2f36",
              borderRadius: 12, maxWidth: 720, marginLeft: "auto", marginRight: "auto",
              color: "#e8eaed", fontSize: 16, textAlign: "left", animation: "vyzen-fade-in 320ms ease-out both"
            }}>
              <div style={{ fontWeight: 600, marginBottom: 12, color: "#9aa0a6", display: "flex", alignItems: "center", gap: 8 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
                Suggested Actions
              </div>
              <ol style={{ paddingLeft: 20, margin: 0, display: "grid", gap: 12 }}>
                {parseTasks(task).map((item, idx) => (
                  <li key={idx} style={{ lineHeight: 1.6 }}>
                    <button
                      onClick={() => handleTaskClick(item)}
                      style={{
                        all: "unset",
                        cursor: "pointer",
                        color: "#8ab4f8",
                        borderBottom: "1px dashed rgba(138,180,248,0.3)",
                        transition: "color 0.2s ease"
                      }}
                      onMouseEnter={e => e.currentTarget.style.color = "#fff"}
                      onMouseLeave={e => e.currentTarget.style.color = "#8ab4f8"}
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}

      {error && <div style={{ color: "#ff5252", marginTop: 20, background: "rgba(255,82,82,0.1)", padding: "10px 20px", borderRadius: 8, display: "inline-block" }}>{error}</div>}

      <VyzenChat ref={chatRef} />

      <style jsx global>{`
        @keyframes vyzen-fade-in { 
          from { opacity: 0; transform: translateY(10px); } 
          to { opacity: 1; transform: translateY(0); } 
        }
        
        .speaker-button:hover {
          background: rgba(26,115,232,0.25) !important;
          transform: scale(1.1) rotate(-5deg);
          box-shadow: 0 0 20px rgba(26,115,232,0.3);
        }
        
        .speaker-button:active {
          transform: scale(0.9);
        }

        input[type="file"]::file-selector-button {
          padding: 8px 16px;
          border-radius: 8px;
          border: 1px solid #333;
          background: #111;
          color: #fff;
          cursor: pointer;
          margin-right: 12px;
          transition: background 0.2s;
        }

        input[type="file"]::file-selector-button:hover {
          background: #222;
        }
      `}</style>
    </main>
  );
}