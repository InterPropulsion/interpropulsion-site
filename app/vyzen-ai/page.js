"use client";

import React, { useState, useEffect, useRef } from "react";

import Image from "next/image";

/* ---------- Simple client TTS (Web Speech API) ---------- */
function useTTS({ rate = 0.95, pitch = 0.8, voiceQuery = /male|en.*(us)?/i } = {}) {
  const synthRef = React.useRef(null);
  const [enabled, setEnabled] = React.useState(true);
  const [voice, setVoice] = React.useState(null);

  React.useEffect(() => {
    synthRef.current = window.speechSynthesis;
    const assign = () => {
      const voices = synthRef.current?.getVoices?.() || [];
      const v =
        voices.find(v => voiceQuery.test(`${v.name} ${v.lang}`)) ||
        voices.find(v => /en/i.test(v.lang)) ||
        voices[0] ||
        null;
      setVoice(v);
    };
    assign();
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = assign;
    }
  }, [voiceQuery]);

  const speak = React.useCallback((text) => {
    if (!enabled || !text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = pitch;
    u.volume = 1.0;
    window.speechSynthesis.speak(u);
  }, [enabled, rate, pitch, voice]);

  const stop = React.useCallback(() => window.speechSynthesis?.cancel(), []);
  return { enabled, setEnabled, speak, stop, voice };
}

async function downscaleToWebP(file, maxSide = 1280, quality = 0.85) {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, w, h);

  const blob = await new Promise(res => canvas.toBlob(res, "image/webp", quality));
  return new File([blob], (file.name || "image") + ".webp", { type: "image/webp" });
}

/* ---------- Health check ---------- */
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
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);
  return state;
}

function OnlineBadge() {
  const { ok, loading } = useBackendHealth();
  const label = loading ? "Checking…" : ok ? "Online" : "Offline";
  const bg = loading ? "#777" : ok ? "#1db954" : "#e53935";
  return (
    <span
      style={{
        display: "inline-block",
        marginTop: 8,
        padding: "4px 10px",
        borderRadius: 999,
        fontSize: 12,
        background: bg,
        color: "#fff",
      }}
    >
      {label}
    </span>
  );
}

/* ---------- Starfield bg ---------- */
function Starfield({ count = 150, speed = 0.05 }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { alpha: true });
    let w, h, rafId;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: Math.random() * 1 + 0.2,
      r: Math.random() * 1.2 + 0.2,
      tw: Math.random() * Math.PI * 2,
    }));

    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.tw += 0.02 + s.z * 0.01;
        const alpha = 0.35 + 0.45 * Math.abs(Math.sin(s.tw));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        s.x -= speed + s.z * 0.6;
        if (s.x < -2) {
          s.x = w + Math.random() * 50;
          s.y = Math.random() * h;
          s.z = Math.random() * 1 + 0.2;
          s.r = Math.random() * 1.2 + 0.2;
          s.tw = Math.random() * Math.PI * 2;
        }
      }
      if (!prefersReduced) rafId = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [count, speed]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        background:
          "radial-gradient(1200px 800px at 50% -200px, rgba(26,115,232,0.08), transparent)",
      }}
    />
  );
}

/* ---------- Chat ref BEFORE handlers ---------- */
const chatRef = React.createRef();

/* ---------- Helpers ---------- */
function parseTasks(taskText) {
  return (taskText || "")
    .split(/\r?\n+/)
    .map(s => s.replace(/^\s*(?:[-*•]|\d+[.)-])\s*/, "").trim())
    .filter(Boolean);
}

function handleTaskClick(item) {
  if (!chatRef.current) return;
  const prompt = `Help me accomplish this step end-to-end:\n\n"${item}"\n\nAsk me the minimal questions you need, then give step-by-step actions.`;
  chatRef.current.openWithPrompt(prompt);
}

/* ---------- Top loading bar ---------- */
function LoadingBar({ active }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    let tick, finish;
    if (active) {
      setW(0);
      tick = setInterval(
        () => setW(p => (p < 90 ? Math.min(90, p + 8 + Math.random() * 6) : p)),
        180
      );
    } else {
      setW(100);
      finish = setTimeout(() => setW(0), 350);
    }
    return () => {
      clearInterval(tick);
      clearTimeout(finish);
    };
  }, [active]);
  return (
    <div
      style={{
        position: "fixed", top: 0, left: 0, right: 0, height: 3,
        background: "transparent", zIndex: 9999, pointerEvents: "none",
      }}
    >
      <div
        style={{
          height: "100%", width: `${w}%`, background: "#1a73e8",
          transition: "width 180ms ease",
          boxShadow: w > 0 ? "0 0 8px rgba(26,115,232,0.6)" : "none",
          opacity: w === 0 ? 0 : 1,
        }}
      />
    </div>
  );
}

const VyzenChat = React.forwardRef(function VyzenChat(_props, ref) {
  const [open, setOpen] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [messages, setMessages] = React.useState([
    { role: "assistant", content: "Hi! I’m Vyzen. How can I help today?" }
  ]);
  const endRef = React.useRef(null);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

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
          borderRadius: 999, padding: "12px 16px", boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
          fontWeight: 600, cursor: "pointer"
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
            <div style={{ marginLeft: "auto", opacity: 0.7, fontSize: 12 }}>Llama 3.x</div>
          </div>

          <div style={{ padding: 12, overflowY: "auto", flex: 1 }}>
            {messages.map((m, i) => (
              <div key={i} style={{ margin: "8px 0", display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                <div
                  style={{
                    maxWidth: "80%",
                    whiteSpace: "pre-wrap",
                    background: m.role === "user" ? "#1f2937" : "#111827",
                    border: "1px solid #2a2f36",
                    borderRadius: 12,
                    padding: "8px 10px",
                    color: "#e5e7eb",
                    fontSize: 14
                  }}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {busy && (
              <div style={{ margin: "8px 0", display: "flex" }}>
                <div style={{ background: "#111827", border: "1px solid #2a2f36", borderRadius: 12, padding: "8px 10px", color: "#9ca3af", fontSize: 14 }}>
                  Thinking…
                </div>
              </div>
            )}
            <div ref={endRef} />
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
              type="submit"
              disabled={busy || !input.trim()}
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

  // task generation
  const [task, setTask] = useState("");
  const [taskLoading, setTaskLoading] = useState(false);

  // MAX payload (headline, bullets, svg, depth, etc.)
  const [maxPayload, setMaxPayload] = useState(null);

  const { enabled: ttsOn, setEnabled: setTtsOn, speak, stop } = useTTS({
    rate: 0.92, pitch: 0.75, voiceQuery: /baritone|male|en.*us/i
  });

  React.useEffect(() => {
    speak("Hello user, select an image you want to know about.");
  }, [speak]);

  React.useEffect(() => {
    if (caption) speak(caption);
  }, [caption, speak]);

  React.useEffect(() => {
    if (task) speak(task);
  }, [task, speak]);

  function onFileChange(e) {
    setFile(e.target.files?.[0] || null);
    setCaption("");
    setTask("");
    setError("");
    setMaxPayload(null);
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
      const small = await downscaleToWebP(file, 1280, 0.85);
      fd.append("file", small);

      const res = await fetch("/api/analyze", { method: "POST", body: fd });
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(text);
      }
      if (!res.ok) throw new Error(data.detail || "Server error");
      setCaption(data.caption || "(no caption)");
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyzeMax() {
    if (!file) return alert("Pick an image first.");
    setLoading(true);
    setError("");
    try {
      const fd = new FormData();
      const small = await downscaleToWebP(file, 1280, 0.85);
      fd.append("file", small);

      const res = await fetch("/api/max-analyze", { method: "POST", body: fd });
      const text = await res.text();
      const data = JSON.parse(text);

      if (!res.ok) throw new Error(data.detail || "Server error");
      setCaption(data.headline || "(no headline)");
      setTask((data.affordances || []).map((a, i) => `${i + 1}. ${a}`).join("\n"));
      setMaxPayload(data);
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateTask() {
    if (!caption) return;
    setTaskLoading(true);
    setTask("");
    try {
      const r = await fetch("/api/generate-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Task gen failed");
      setTask(j.task);
    } catch (e) {
      setTask(`(error) ${String(e.message || e)}`);
    } finally {
      setTaskLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#050505",
        color: "#f5f5f5",
        fontFamily: "system-ui, sans-serif",
        textAlign: "center",
        paddingTop: 80,
        position: "relative",
        zIndex: 1,
      }}
    >
      <LoadingBar active={loading || taskLoading} />
      <Starfield count={240} speed={0.4} />

      <style jsx global>{`
        @keyframes vyzen-fade-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes vyzen-pulse {
          0% { box-shadow: 0 0 0 rgba(26,115,232,0); border-color: #222; }
          35% { box-shadow: 0 0 24px rgba(26,115,232,0.35); border-color: rgba(26,115,232,0.55); }
          70% { box-shadow: 0 0 12px rgba(26,115,232,0.18); border-color: rgba(26,115,232,0.35); }
          100% { box-shadow: 0 0 0 rgba(26,115,232,0); border-color: #222; }
        }
        @keyframes vyzen-spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* Accessible brand heading (screen readers/SEO) */}
<h1 style={{
  position: "absolute",
  width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden",
  clip: "rect(0,0,0,0)", whiteSpace: "nowrap", border: 0
}}>
  Vyzen AI
</h1>

{/* Logo */}
<div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
  <Image
    src="/brand/vyzen-logo.png"
    alt="Vyzen"
    width={270}        // adjust as you like
    height={94.50}       // keep aspect ratio roughly correct
    priority
    style={{
      height: "auto",
      filter: "drop-shadow(0 0 24px rgba(255,255,255,0.08))",
    }}
  />
</div>

<p style={{ color: "#aaa", marginBottom: 10 }}>
  Visualize your image — Load your file to get the textual meaning.
</p>

      <OnlineBadge />

      <div style={{ marginTop: 20 }}>
        <input type="file" accept="image/*" onChange={onFileChange} style={{ marginTop: 16 }} />
      </div>

      <button
        onClick={handleAnalyze}
        disabled={loading || !file}
        style={{
          marginTop: 12,
          padding: "10px 16px",
          background: "#000",
          color: "#fff",
          border: "1px solid #333",
          borderRadius: 8,
          cursor: loading ? "not-allowed" : "pointer",
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        {loading && (
          <span
            style={{
              width: 14, height: 14, borderRadius: "50%",
              border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff",
              display: "inline-block", animation: "vyzen-spin 0.8s linear infinite",
            }}
          />
        )}
        {loading ? "Analyzing..." : "Analyze Image"}
      </button>

      <button
        onClick={handleAnalyzeMax}
        disabled={loading || !file}
        style={{ marginLeft: 8, padding: "10px 16px", background:"#0b0d10", color:"#fff", border:"1px solid #333", borderRadius:8 }}
      >
        Analyze (MAX)
      </button>

      {/* Caption card */}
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
            animation: "vyzen-fade-in 420ms ease-out both, vyzen-pulse 1200ms ease-out 1",
          }}
        >
          <div style={{ color: "#9aa0a6", fontSize: 12, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>
            Caption
          </div>
          <div style={{ fontSize: 18, lineHeight: 1.8, fontWeight: 500, color: "#f5f5f5" }}>
            {caption}
          </div>
        </div>
      )}

      {/* Generate task + output */}
      {caption && (
        <>
          <button
            onClick={handleGenerateTask}
            disabled={taskLoading}
            style={{
              marginTop: 14,
              padding: "8px 14px",
              background: "#111",
              color: "#fff",
              border: "1px solid #2a2a2a",
              borderRadius: 8,
              cursor: taskLoading ? "not-allowed" : "pointer",
            }}
          >
            {taskLoading ? "Thinking..." : "Generate Task"}
          </button>

          {task && (
            <div
              style={{
                marginTop: 14,
                padding: 16,
                background: "#0b0c10",
                border: "1px dashed #2b2f36",
                borderRadius: 8,
                maxWidth: 720,
                marginLeft: "auto",
                marginRight: "auto",
                color: "#e8eaed",
                fontSize: 16,
                textAlign: "left",
                animation: "vyzen-fade-in 320ms ease-out both"
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: 8, color: "#9aa0a6" }}>Suggested actions</div>
              <ol style={{ paddingLeft: 18, margin: 0, display: "grid", gap: 8 }}>
                {parseTasks(task).map((item, idx) => (
                  <li key={idx} style={{ lineHeight: 1.6 }}>
                    <button
                      onClick={() => handleTaskClick(item)}
                      style={{
                        all: "unset",
                        cursor: "pointer",
                        color: "#e5e7eb",
                        borderBottom: "1px dashed rgba(229,231,235,0.35)"
                      }}
                      title="Open Vyzen chat and execute this"
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ol>
              <div style={{ marginTop: 10, fontSize: 12, color: "#9aa0a6" }}>
                Tip: Click any step to open Vyzen and get guided execution.
              </div>
            </div>
          )}
        </>
      )}

      {/* MAX payload renders */}
      {maxPayload?.summary && (
        <div style={{
          marginTop: 18,
          padding: 16,
          background: "#0b0c10",
          border: "1px solid #222",
          borderRadius: 10,
          maxWidth: 720,
          marginLeft: "auto",
          marginRight: "auto",
          textAlign: "left",
          animation: "vyzen-fade-in 320ms ease-out both"
        }}>
          <div style={{ fontWeight: 600, marginBottom: 6, color: "#9aa0a6" }}>MAX Summary</div>
          <div style={{ color: "#e5e7eb" }}>{maxPayload.summary}</div>
          {Array.isArray(maxPayload.bullets) && maxPayload.bullets.length > 0 && (
            <ul style={{ marginTop: 8, paddingLeft: 18 }}>
              {maxPayload.bullets.map((b, i) => <li key={i}>{b}</li>)}
            </ul>
          )}
        </div>
      )}

      {maxPayload?.layout_svg && (
        <div
          style={{
            marginTop: 20,
            border: "1px solid #222",
            borderRadius: 10,
            overflow: "hidden",
            background: "#0a0a0a",
            maxWidth: 720,
            marginLeft: "auto",
            marginRight: "auto"
          }}
          dangerouslySetInnerHTML={{ __html: maxPayload.layout_svg }}
        />
      )}

      {maxPayload?.depth_preview && (
        <img
          src={maxPayload.depth_preview}
          alt="depth"
          style={{ marginTop: 12, maxWidth: 720, width: "100%", borderRadius: 8 }}
        />
      )}

      {error && <p style={{ color: "#f66", marginTop: 12 }}>{error}</p>}

      <VyzenChat ref={chatRef} />
    </main>
  );
}
