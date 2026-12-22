"use client";

import { useState } from "react";
import Link from "next/link";

export default function VolunteerLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setErrorMessage("");
    setLoading(true);

    try {
      const res = await fetch("/api/volunteer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password: password.trim() }),
      });
      const data = await res.json();
      if (!data.success) {
        setErrorMessage(data.error || "Invalid volunteer credentials.");
        setLoading(false);
        return;
      }

      sessionStorage.setItem("ugham_volunteer_session", JSON.stringify(data.volunteer));
      window.location.href = "/volunteer-portal";
    } catch {
      setErrorMessage("Could not connect to volunteer authentication server.");
      setLoading(false);
    }
  };

  return (
    <main className="login-page-bg">
      <div
        style={{
          position: "absolute",
          width: "min(680px, 94vw)",
          height: "420px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(37, 99, 235, 0.14) 0%, rgba(124, 58, 237, 0.08) 50%, transparent 75%)",
          top: "10px",
          left: "50%",
          transform: "translateX(-50%)",
          filter: "blur(68px)",
          pointerEvents: "none",
        }}
      />

      <div className="login-two-col-shell">
        {/* Left Column */}
        <div className="login-two-col-brand">
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "10px 18px",
                borderRadius: "14px",
                background: "#ffffff",
                marginBottom: "28px",
              }}
            >
              <img
                src="/assets/img/logo.png"
                alt="UGHAM Logo"
                style={{ height: "42px", width: "auto", objectFit: "contain" }}
              />
            </div>

            <h1
              style={{
                fontSize: "clamp(28px, 3.6vw, 38px)",
                fontWeight: 900,
                color: "#ffffff",
                margin: "0 0 14px 0",
                letterSpacing: "-0.02em",
                lineHeight: 1.15,
                fontFamily: "'Outfit', sans-serif",
              }}
            >
              Volunteer Check-In Portal
            </h1>
            <p
              style={{
                color: "rgba(255,255,255,0.86)",
                fontSize: "15px",
                margin: 0,
                lineHeight: 1.65,
                fontFamily: "'Inter', sans-serif",
              }}
            >
              Scan student attendance QR tickets at the registration desk, verify individual squad members with checkboxes, and sync arrivals directly to Admin Attendance in real time.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px", borderTop: "1px solid rgba(255,255,255,0.16)", paddingTop: "22px" }}>
            {[
              "Instant camera QR scanning & manual Scan ID lookup",
              "Student-level checkbox verification per squad",
              "Live attendance sync to Admin Dashboard",
            ].map((item) => (
              <div key={item} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13.5px", color: "#e9d5ff", fontWeight: 600 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f0abfc" strokeWidth="2.6" style={{ flexShrink: 0 }}>
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column */}
        <div className="login-two-col-form">
          <div style={{ marginBottom: "28px" }}>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Volunteer Sign In
            </h2>
          </div>

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            <div>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "6px" }}>
                Username or Email *
              </label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <span style={{ position: "absolute", left: "4px", color: "#94a3b8", display: "flex", pointerEvents: "none" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
                <input
                  type="text"
                  placeholder="Enter volunteer username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  disabled={loading}
                  className="login-bottom-input"
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "6px" }}>
                Password *
              </label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <span style={{ position: "absolute", left: "4px", color: "#94a3b8", display: "flex", pointerEvents: "none" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter volunteer password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="login-bottom-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  style={{ position: "absolute", right: "4px", background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", padding: "6px" }}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div style={{ padding: "12px 14px", borderRadius: "10px", background: "#fef2f2", border: "1.5px solid #fecaca", color: "#dc2626", fontSize: "13px", fontWeight: 700 }}>
                {errorMessage}
              </div>
            )}

            <button type="submit" disabled={loading} className="ugham-io-button">
              <span>{loading ? "Signing In..." : "Open Scanner Desk"}</span>
              <div className="ugham-io-icon">
                <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M0 0h24v24H0z" fill="none" />
                  <path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor" />
                </svg>
              </div>
            </button>
          </form>

          <div style={{ marginTop: "24px", paddingTop: "18px", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <Link href="/login" style={{ color: "#475569", fontSize: "13px", textDecoration: "none", fontWeight: 600 }}>
              ← Back to Participant Login
            </Link>
            <span style={{ fontSize: "12px", color: "#94a3b8", fontWeight: 600 }}>
              Credentials issued by Admin
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
