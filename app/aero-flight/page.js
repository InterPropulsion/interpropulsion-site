import Link from "next/link";

export default function AeroFlight() {
  return (
    <main style={{
      minHeight: "100svh",
      background: "#0b0b0b",
      color: "#f5f5f5",
      fontFamily: "system-ui,-apple-system,Segoe UI,Roboto,sans-serif"
    }}>
      <div style={{ maxWidth: 900, margin: "60px auto", padding: "0 20px" }}>
        <Link href="/" style={{ color: "#bdbdbd", textDecoration: "none" }}>
          ← Back
        </Link>
        <h1 style={{ margin: "16px 0 8px" }}>Aero Flight</h1>
        <p style={{ color: "#c8c8c8" }}>
          Flight stack, telemetry, planning, and analytics dashboards for
          autonomous operations.
        </p>
      </div>
    </main>
  );
}
