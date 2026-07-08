// app/page.js
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/* -------------------- Star / Dust background ONLY -------------------- */
function Starfield() {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { alpha: true });

    let width = 0, height = 0, dpr = Math.max(1, window.devicePixelRatio || 1);
    let particles = [];
    let t = 0;

    // ✨ Tweakables (subtle by default)
    const DENSITY = 0.2;      // particles per 1,000 px² (0.06–0.12 good)
    const BASE_SPEED = 0.04;   // baseline drift speed (px/frame)
    const JITTER = 0.25;       // tiny wobble
    const SIZE_MIN = 0.5;      // radius in CSS px (scaled by DPR)
    const SIZE_MAX = 1.2;
    const ALPHA_MIN = 0.15;    // faint, not glowy
    const ALPHA_MAX = 0.5;

    function rand(a, b) { return a + Math.random() * (b - a); }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      const target = Math.floor((width * height) / 1000 * DENSITY);
      particles = Array.from({ length: target }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: rand(SIZE_MIN, SIZE_MAX),
        a: rand(ALPHA_MIN, ALPHA_MAX),
        vx: rand(-BASE_SPEED, BASE_SPEED),
        vy: rand(-BASE_SPEED, BASE_SPEED),
        o: Math.random() * 1000, // offset for wobble
      }));
    }

    function step() {
      t += 0.003;
      ctx.clearRect(0, 0, width, height);

      // faint vignette for depth (barely visible)
      const g = ctx.createRadialGradient(width/2, height/2, 0, width/2, height/2, Math.max(width, height));
      g.addColorStop(0, "rgba(255,255,255,0.00)");
      g.addColorStop(1, "rgba(255,255,255,0.02)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "#fff";
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // gentle dust wobble
        const wobbleX = Math.sin(t * 2 + p.o) * JITTER;
        const wobbleY = Math.cos(t * 2.2 + p.o) * JITTER;

        p.x += p.vx + wobbleX;
        p.y += p.vy + wobbleY;

        // wrap edges
        if (p.x < -2) p.x = width + 2;
        if (p.x > width + 2) p.x = -2;
        if (p.y < -2) p.y = height + 2;
        if (p.y > height + 2) p.y = -2;

        ctx.globalAlpha = p.a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafRef.current = requestAnimationFrame(step);
    }

    resize();
    step();
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        zIndex: -1,          // stays behind all content
        background: "#0b0b0b"
      }}
    />
  );
}

/* -------------------- Simple Cards (no glow) -------------------- */
function SimpleCard({ href, title, subtitle }) {
  return (
    <Link href={href} className="card">
      <div className="card-body">
        <h3>{title}</h3>
        <p>{subtitle}</p>
      </div>

      <style jsx>{`
        .card {
          border: 1px solid #1b1b1b;
          border-radius: 14px;
          text-decoration: none;
          color: #eaeaea;
          background: rgba(0, 0, 0, 0.35);
          transition: border-color 0.18s ease, transform 0.12s ease;
        }
        .card:hover { border-color: #2a2a2a; transform: translateY(-1px); }
        .card-body { padding: 20px 18px; }
        .card-body h3 { margin: 0 0 6px 0; font-weight: 700; letter-spacing: 0.2px; }
        .card-body p  { margin: 0; color: #bdbdbd; font-size: 14px; }
      `}</style>
    </Link>
  );
}

/* -------------------- Page -------------------- */
export default function Home() {
  return (
    <main className="wrap">
      <Starfield />

      <section className="hero">
        <h1 className="brand">InterPropulsion</h1>
        <p className="tagline">Making InterConnected Propulsions a reality</p>
      </section>

      <section className="grid">
        <SimpleCard
          href="/vyzen-ai"
          title="Vyzen AI"
          subtitle="A Large visual Model (LVM 1.0) that powers Aero Flight "
        />
        <SimpleCard
          href="/aero-flight"
          title="Aero Flight"
          subtitle="Aero is a drone with great controls and Vyzen as its brain"
        />
        <SimpleCard
          href="/papers"
          title="Papers"
          subtitle="Read and publish write-ups on drone and propulsion projects"
        />
      </section>

      <footer className="footer">© {new Date().getFullYear()} InterPropulsion</footer>

      <style jsx>{`
        .wrap {
          min-height: 100svh;
          color: #f5f5f5;
          font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .hero {
          text-align: center;
          margin-top: 20vh;
          margin-bottom: 80px;
          padding: 0 20px;
        }
        .brand {
          margin: 0;
          font-size: clamp(50px, 6vw, 82px);
          font-weight: 800;
          letter-spacing: -0.5px;
        }
        .tagline {
          color: #c8c8c8;
          font-size: 18px;
          margin-top: 16px;
          line-height: 1.5;
          max-width: 720px;
          margin-inline: auto;
        }
        .grid {
          max-width: 900px;
          width: 100%;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 16px;
          padding: 0 20px 60px;
        }
        .footer {
          border-top: 1px solid #141414;
          padding: 28px 20px;
          text-align: center;
          color: #a9a9a9;
          margin-top: auto;
          width: 100%;
        }

        @media (prefers-reduced-motion: reduce) {
          :global(canvas) { display: none; }
          .wrap { background: #0b0b0b; }
        }
      `}</style>
    </main>
  );
}
