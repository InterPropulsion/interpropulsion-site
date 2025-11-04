"use client";
import { useEffect, useState } from "react";

export function useSessionClient() {
  const [session, setSession] = useState(null);
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/auth/session", { cache: "no-store" });
        const j = await r.json();
        setSession(j?.user ? j : null);
      } catch { setSession(null); }
    })();
  }, []);
  return session;
}
