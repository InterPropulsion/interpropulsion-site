"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";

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

  return { enabled, setEnabled, speak };
}

/* ---------- helpers ---------- */
async function downscaleToWebP(file, maxSide = 1280, quality = 0.85) {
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

/* ---------- brand bar ---------- */
function TopBrandBar({ loadingActive, heightPx = 112 }) {
  return (
    <div style={{
      position:"fixed", top:0, left:0, right:0, height:`${heightPx}px`,
      display:"flex", alignItems:"center", justifyContent:"center",
      zIndex:10,
      background:"linear-gradient(90deg,#0A0F14 0%,#0D1117 30%,#0D1117 70%,#0A0F14 100%)",
      borderBottom:"1px solid rgba(255,255,255,0.06)", boxShadow:"0 12px 40px rgba(0,0,0,0.45)"
    }}>
      {/* decorative accent strip */}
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

/* ---------- loading bar (progress) ---------- */
function LoadingBar({ active, percent }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!active) {
      setProgress(0);
      return;
    }
    // simulate smooth ramp-up until backend completes
    const tick = setInterval(() => {
      setProgress(p => {
        if (p >= 99) return 99;
        // fast at start, slower later
        const delta = p < 70 ? 8 : p < 90 ? 4 : 1;
        return Math.min(p + delta, 99);
      });
    }, 200);
    return () => clearInterval(tick);
  }, [active]);

  // when backend sends explicit percent (future use), override
  const bar = percent || progress;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 6,
        background: "transparent",
        zIndex: 9999,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${bar}%`,
          background: "linear-gradient(90deg, #1a73e8, #3aaaff)",
          transition: "width 180ms ease",
          boxShadow: bar > 0 ? "0 0 8px rgba(26,115,232,0.6)" : "none",
          opacity: bar === 0 ? 0 : 1,
          borderRadius: "0 6px 6px 0",
        }}
      />
      {active && (
        <div
          style={{
            position: "fixed",
            top: 10,
            right: 20,
            fontSize: 12,
            color: "#8ab4f8",
            fontFamily: "monospace",
            opacity: 0.8,
          }}
        >
          {Math.floor(bar)}%
        </div>
      )}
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
    setLoading(true); setError(""); setCaption(""); setTask(""); setMaxPayload(null);
    try {
      const fd = new FormData();
      const small = await downscaleToWebP(file, 1280, 0.85);
      fd.append("file", small);
      const res = await fetch("/api/analyze", { method: "POST", body: fd });
      const text = await res.text();
      const data = JSON.parse(text);
      if (!res.ok) throw new Error(data.detail || "Server error");
      setCaption(data.caption || "(no caption)");
    } catch (e) { setError(String(e.message || e)); }
    finally { setLoading(false); }
  }

 async function handleAnalyzeMax() {
  if (!file) return alert("Pick an image first.");
  setLoading(true); setError("");
  try {
    const fd = new FormData();
    const small = await downscaleToWebP(file, 1280, 0.85);
    fd.append("file", small);

    const res = await fetch("/api/max-analyze", { method: "POST", body: fd });
    const text = await res.text();
    const data = JSON.parse(text);

    if (!res.ok) throw new Error(data.detail || "Server error");

    // 👇 prefer the fused caption
    setCaption(data.caption || data.headline || "(no caption)");

    setTask((data.affordances || []).map((a,i)=>`${i+1}. ${a}`).join("\n"));
    setMaxPayload(data);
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
  const BRAND_BAR_H = 70; // << change this to adjust top bar height

  return (
    <main style={{
      minHeight:"100vh", background:"#050505", color:"#f5f5f5",
      fontFamily:"system-ui, sans-serif", textAlign:"center",
      paddingTop: BRAND_BAR_H + 20, position:"relative", zIndex:1
    }}>
      <TopBrandBar loadingActive={loadingActive} heightPx={BRAND_BAR_H} />
      <LoadingBar active={loadingActive} />
      <Starfield count={240} speed={0.4} />

      <OnlineBadge />
      <p style={{ color:"#aaa", marginBottom:10 }}>
        Visualize your image — Load your file to get the textual meaning.
      </p>

      <div style={{ marginTop:20 }}>
        <input type="file" accept="image/*" onChange={onFileChange} style={{ marginTop:16 }} />
      </div>

      {/* Analyze buttons */}
      <button
        onClick={handleAnalyze}
        disabled={loadingActive || !file}
        style={{
          marginTop:12, padding:"10px 16px", background:"#000", color:"#fff",
          border:"1px solid #333", borderRadius:8, cursor:loadingActive?"not-allowed":"pointer",
          display:"inline-flex", alignItems:"center", gap:8
        }}
      >
        {loading && (
          <span style={{
            width:14, height:14, borderRadius:"50%",
            border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"#fff",
            display:"inline-block", animation:"vyzen-spin 0.8s linear infinite"
          }}/>
        )}
        {loading ? "Analyzing..." : "Analyze Image"}
      </button>

      <button
        onClick={handleAnalyzeMax}
        disabled={loadingActive || !file}
        style={{ marginLeft:8, padding:"10px 16px", background:"#0b0d10", color:"#fff", border:"1px solid #333", borderRadius:8 }}
      >
        Analyze (MAX)
      </button>

      {/* caption card */}
      {caption && (
        <div key={caption} style={{
          marginTop:40, padding:24, background:"#0f0f10", border:"1px solid #222",
          borderRadius:10, maxWidth:720, marginLeft:"auto", marginRight:"auto",
          textAlign:"center", animation:"vyzen-fade-in 420ms ease-out both"
        }}>
          <div style={{ color:"#9aa0a6", fontSize:12, marginBottom:8, textTransform:"uppercase", letterSpacing:1 }}>
            Caption
          </div>
          <div style={{ fontSize:18, lineHeight:1.8, fontWeight:500, color:"#f5f5f5" }}>
            {caption}
          </div>
        </div>
      )}

      {/* generate task */}
      {caption && (
        <>
          <button
            onClick={handleGenerateTask}
            disabled={taskLoading}
            style={{
              marginTop:14, padding:"8px 14px", background:"#111", color:"#fff",
              border:"1px solid #2a2a2a", borderRadius:8, cursor:taskLoading?"not-allowed":"pointer"
            }}
          >
            {taskLoading ? "Thinking..." : "Generate Task"}
          </button>

          {task && (
            <div style={{
              marginTop:14, padding:16, background:"#0b0c10", border:"1px dashed #2b2f36",
              borderRadius:8, maxWidth:720, marginLeft:"auto", marginRight:"auto",
              color:"#e8eaed", fontSize:16, textAlign:"left", animation:"vyzen-fade-in 320ms ease-out both"
            }}>
              <div style={{ fontWeight:600, marginBottom:8, color:"#9aa0a6" }}>Suggested actions</div>
              <ol style={{ paddingLeft:18, margin:0, display:"grid", gap:8 }}>
                {parseTasks(task).map((item, idx) => (
                  <li key={idx} style={{ lineHeight:1.6 }}>
                    <button
                      onClick={() => handleTaskClick(item)}
                      style={{
                        all:"unset",
                        cursor:"pointer",
                        color:"#8ab4f8",
                        borderBottom:"1px dashed rgba(138,180,248,0.5)"
                      }}
                      title="Open Vyzen (Llama 3.1) to execute this step"
                      onMouseEnter={e => e.currentTarget.style.color = "#bcd3ff"}
                      onMouseLeave={e => e.currentTarget.style.color = "#8ab4f8"}
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ol>
              <div style={{ marginTop:10, fontSize:12, color:"#9aa0a6" }}>
                Tip: Click any action to open <strong>Vyzen</strong> (Llama&nbsp;3.1) pre-filled with that step, and get guided execution.
              </div>
            </div>
          )}
        </>
      )}

      {/* MAX payload renders */}
      {maxPayload?.summary && (
        <div style={{
          marginTop:18, padding:16, background:"#0b0c10", border:"1px solid #222",
          borderRadius:10, maxWidth:720, marginLeft:"auto", marginRight:"auto", textAlign:"left",
          animation:"vyzen-fade-in 320ms ease-out both"
        }}>
          <div style={{ fontWeight:600, marginBottom:6, color:"#9aa0a6" }}>MAX Summary</div>
          <div style={{ color:"#e5e7eb" }}>{maxPayload.summary}</div>
          {Array.isArray(maxPayload.bullets) && maxPayload.bullets.length > 0 && (
            <ul style={{ marginTop:8, paddingLeft:18 }}>
              {maxPayload.bullets.map((b,i)=><li key={i}>{b}</li>)}
            </ul>
          )}
        </div>
      )}

      {maxPayload?.layout_svg && (
        <div style={{
          marginTop:20, border:"1px solid #222", borderRadius:10, overflow:"hidden",
          background:"#0a0a0a", maxWidth:720, marginLeft:"auto", marginRight:"auto"
        }} dangerouslySetInnerHTML={{ __html: maxPayload.layout_svg }}/>
      )}

      {maxPayload?.depth_preview && (
        <img src={maxPayload.depth_preview} alt="depth"
             style={{ marginTop:12, maxWidth:720, width:"100%", borderRadius:8 }}/>
      )}

      {error && <p style={{ color:"#f66", marginTop:12 }}>{error}</p>}

      {/* Chat (needed for Suggested actions to open prompts) */}
      <VyzenChat ref={chatRef} />

      <style jsx global>{`
        @keyframes vyzen-fade-in { from { opacity:0; transform: translateY(6px); } to { opacity:1; transform:none; } }
        @keyframes vyzen-spin { to { transform: rotate(360deg); } }
      `}</style>
    </main>
  );
}
