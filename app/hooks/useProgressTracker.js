// app/hooks/useProgressTracker.js
"use client";

import { useState, useEffect } from "react";

export function useProgressTracker(pid, auto = true) {
  const [percent, setPercent] = useState(0);
  const [stage, setStage] = useState("queued");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!pid || !auto) return;
    let active = true;

    async function poll() {
      while (active && !done) {
        try {
          const r = await fetch(`/progress/${pid}?t=${Date.now()}`, { cache: "no-store" });
          if (!r.ok) break;
          const data = await r.json();
          setPercent(data.percent || 0);
          setStage(data.stage || "...");
          setDone(data.done || false);
          setError(data.error || "");
          if (data.done || data.error) break;
        } catch (err) {
          console.error("progress poll err:", err);
          break;
        }
        await new Promise(res => setTimeout(res, 250));
      }
    }

    poll();
    return () => { active = false; };
  }, [pid]);

  return { percent, stage, done, error };
}
