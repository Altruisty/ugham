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
      <div className="login-two-col-shell">
        <div className="login-two-col-brand">
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", padding: "10px 18px", borderRadius: "14px", background: "#ffffff", marginBottom: "28px" }}>
              <img src="/assets/img/logo.png" alt="UGHAM Logo" style={{ height: "42px", width: "auto", objectFit: "contain" }} />
            </div>
            <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(28px, 3.6vw, 36px)", fontWeight: 900, margin: "0 0 12px", color: "#ffffff" }}>
              Jury Evaluation Panel
            </h1>
            <p style={{ fontSize: "15px", color: "rgba(255,255,255,0.84)", margin: 0, lineHeight: 1.65 }}>
              Sign in with your assigned jury credentials to review submissions, score teams, and provide technical evaluation feedback.
            </p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", borderTop: "1px solid rgba(255,255,255,0.16)", paddingTop: "20px", fontSize: "13.5px", color: "#e9d5ff", fontWeight: 600 }}>
            <span>• Inspect Round 1 PPT decks &amp; Round 2 video demos</span>
            <span>• Submit live jury feedback &amp; finalist selections</span>
          </div>
        </div>

        <div className="login-two-col-form">
          <div style={{ marginBottom: "24px" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", color: "#7C3AED", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
              UGHAM Evaluation Desk
            </span>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Jury Sign In
            </h2>
          </div>

          {error && (
            <div style={{ padding: "11px 14px", borderRadius: "10px", background: "rgba(239, 68, 68, 0.08)", border: "1px solid rgba(239, 68, 68, 0.25)", color: "#dc2626", fontSize: "13px", fontWeight: 700, marginBottom: "18px" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            <div>
              <label className="admin-studio-label">Jury Username *</label>
              <input
                type="text"
                className="login-bottom-input"
                style={{ paddingLeft: "4px" }}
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
                  className="login-bottom-input"
                  style={{ paddingLeft: "4px", paddingRight: "56px" }}
                  placeholder="Enter Jury Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  style={{ position: "absolute", right: "4px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#7C3AED", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                >
                  {showPass ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="ugham-io-button">
              <span>{loading ? "Signing In..." : "Sign In to Evaluation Desk"}</span>
              <div className="ugham-io-icon">
                <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M0 0h24v24H0z" fill="none"></path>
                  <path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor"></path>
                </svg>
              </div>
            </button>
          </form>

          <div style={{ marginTop: "22px", paddingTop: "16px", borderTop: "1px solid #f1f5f9", fontSize: "13px" }}>
            <Link href="/login" style={{ color: "#7C3AED", fontWeight: 700, textDecoration: "none" }}>
              ← Back to Participant &amp; Institution Login
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
