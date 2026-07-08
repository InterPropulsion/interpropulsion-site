"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function TestLogin() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/auth/session");
      const data = await res.json();
      setSession(data?.user || null);
    })();
  }, []);

  if (session) {
    return (
      <div style={{ textAlign: "center", marginTop: "100px" }}>
        <h2>✅ Logged in as {session.name}</h2>
        <p>{session.email}</p>
        <form method="post" action="/api/auth/signout">
          <button style={{ marginTop: 20, padding: 10 }}>Sign out</button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ textAlign: "center", marginTop: "100px" }}>
      <h2>Vyzen AI Login Test</h2>
      <Link
        href="/api/auth/signin/google"
        style={{
          display: "inline-block",
          marginTop: 20,
          padding: "10px 20px",
          background: "#1a73e8",
          color: "#fff",
          borderRadius: 6,
          fontWeight: 600,
          textDecoration: "none"
        }}
      >
        Sign in with Google
      </Link>
    </div>
  );
}
