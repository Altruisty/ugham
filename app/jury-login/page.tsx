"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function JuryLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password.trim()) {
      setError("Please enter both your Jury username and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/jury/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password: password.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Invalid jury credentials.");
      }
      sessionStorage.setItem(
        "ugham_jury_session",
        JSON.stringify({ jury: data.jury, username: username.trim(), password: password.trim() })
      );
      router.push("/jury-portal");
    } catch (err: any) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #3b0764 100%)",
        padding: "140px 20px 80px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        className="modal-animate-in"
        style={{
          maxWidth: "440px",
          width: "100%",
          background: "#ffffff",
          borderRadius: "28px",
          padding: "40px 32px",
          boxShadow: "0 28px 70px rgba(0, 0, 0, 0.45)",
          border: "1.5px solid #e2e8f0",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "26px" }}>
          <span
            style={{
              display: "inline-block",
              fontSize: "10.5px",
              fontWeight: 800,
              letterSpacing: "0.9px",
              textTransform: "uppercase",
              color: "#7C3AED",
              background: "rgba(124, 58, 237, 0.1)",
              padding: "5px 12px",
              borderRadius: "999px",
              marginBottom: "12px",
            }}
          >
            UGHAM EVALUATION BOARD
          </span>
          <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "26px", fontWeight: 900, margin: "0 0 8px", color: "#0f172a" }}>
            Jury Panel Sign In
          </h1>
          <p style={{ fontSize: "13.5px", color: "#64748b", margin: 0, lineHeight: 1.55 }}>
            Enter your event-assigned Jury username and passkey issued by Ugham Admin.
          </p>
        </div>

        {error && (
          <div
            style={{
              padding: "11px 14px",
              borderRadius: "12px",
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid rgba(239, 68, 68, 0.25)",
              color: "#dc2626",
              fontSize: "13px",
              fontWeight: 700,
              marginBottom: "18px",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <label className="admin-studio-label">Jury Username *</label>
            <input
              type="text"
              className="admin-studio-input"
              placeholder="e.g. jury_hackpick_01"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="admin-studio-label">Passkey / Password *</label>
            <div style={{ position: "relative" }}>
              <input
                type={showPass ? "text" : "password"}
                className="admin-studio-input"
                placeholder="Enter Jury Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ paddingRight: "64px" }}
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                style={{
                  position: "absolute",
                  right: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "#7C3AED",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
            style={{ width: "100%", justifyContent: "center", padding: "14px", borderRadius: "12px", marginTop: "6px" }}
          >
            {loading ? "Verifying Jury Credentials..." : "Open Evaluation Desk →"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: "22px", fontSize: "12.5px", color: "#64748b" }}>
          <Link href="/login" style={{ color: "#7C3AED", fontWeight: 700, textDecoration: "none" }}>
            ← Back to Student &amp; Institution Login
          </Link>
        </div>
      </div>
    </main>
  );
}
