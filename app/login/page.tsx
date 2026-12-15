"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  // Form State: Single unified Username & Password
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Modal State for Unregistered Users
  const [showUnregisteredModal, setShowUnregisteredModal] = useState(false);
  const [unregisteredEmail, setUnregisteredEmail] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // Prevent multiple clicks

    setErrorMessage("");
    setLoading(true);

    try {
      const u = username.trim();
      const p = password.trim();

      if (!u || !p) {
        setErrorMessage("Please enter both username and password.");
        setLoading(false);
        return;
      }

      // Call central verification API
      const res = await fetch("/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: u, password: p }),
      });

      const data = await res.json();

      if (data.success) {
        if (data.role === "admin") {
          // Admin Authorized
          sessionStorage.setItem("ugham_admin_auth", "true");
          window.dispatchEvent(new Event("ugham_auth_change"));
          window.location.href = data.redirectUrl || "/myadmin";
        } else {
          // Participant Authorized
          sessionStorage.setItem("ugham_portal_user", JSON.stringify(data.user));
          window.dispatchEvent(new Event("ugham_auth_change"));
          window.location.href = "/portal";
        }
      } else {
        if (data.notRegistered) {
          // User is not registered in any event
          setUnregisteredEmail(u);
          setShowUnregisteredModal(true);
        } else {
          setErrorMessage(data.error || "Login failed. Please verify your credentials.");
        }
        setLoading(false);
      }
    } catch (err: any) {
      setErrorMessage("Could not reach authentication server. Please check your network connection.");
      setLoading(false);
    }
  };

  return (
    <main className="login-page-bg">
      {/* Background Soft Ambient Glow */}
      <div
        style={{
          position: "absolute",
          width: "min(680px, 94vw)",
          height: "420px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(124, 58, 237, 0.14) 0%, rgba(192, 38, 211, 0.08) 50%, transparent 75%)",
          top: "10px",
          left: "50%",
          transform: "translateX(-50%)",
          filter: "blur(68px)",
          pointerEvents: "none",
        }}
      ></div>

      <div className="login-two-col-shell">
        {/* Left Column: UGHAM Identity & Highlights */}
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
              Welcome Back to UGHAM
            </h1>
            <p
              style={{
                color: "rgba(255,255,255,0.84)",
                fontSize: "15px",
                margin: 0,
                lineHeight: 1.65,
                fontFamily: "'Inter', sans-serif",
              }}
            >
              Sign in with your account credentials to manage event registrations, submit round deliverables, view schedules, and download verified certificates.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px", borderTop: "1px solid rgba(255,255,255,0.16)", paddingTop: "22px" }}>
            {[
              "Track live competition rounds and countdown timers",
              "Manage your team roster, check-in ID & jury schedule",
              "Access certificates, event guides & support tickets",
            ].map((item) => (
              <div key={item} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13.5px", color: "#e9d5ff", fontWeight: 600 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f0abfc" strokeWidth="2.6" style={{ flexShrink: 0 }}>
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Clean Bottom-Border Form */}
        <div className="login-two-col-form">
          <div style={{ marginBottom: "24px" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", color: "#7C3AED", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
              Participant &amp; Executive Sign In
            </span>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Account Login
            </h2>
          </div>

          {/* Quick Credential Helper */}
          <div className="login-default-pass-pill" style={{ padding: "10px 14px", marginBottom: "22px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "12.5px", fontWeight: 700 }}>Default Password:</span>
              <code
                style={{
                  color: "#0f172a",
                  fontWeight: 800,
                  background: "#ffffff",
                  padding: "3px 9px",
                  borderRadius: "6px",
                  border: "1px solid #e2e8f0",
                  fontFamily: "monospace",
                  fontSize: "12.5px",
                }}
              >
                UGHAM2026
              </code>
            </div>
            <button
              type="button"
              onClick={() => setPassword("UGHAM2026")}
              style={{
                background: "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)",
                border: "none",
                color: "#ffffff",
                borderRadius: "8px",
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              Auto-Fill
            </button>
          </div>

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            {/* Username / Email Field */}
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#334155",
                  textTransform: "uppercase",
                  letterSpacing: "0.8px",
                  marginBottom: "6px",
                }}
              >
                Email Address *
              </label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <span style={{ position: "absolute", left: "4px", color: "#94a3b8", display: "flex", pointerEvents: "none" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
                  </svg>
                </span>
                <input
                  type="text"
                  placeholder="e.g. member@example.com"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  disabled={loading}
                  className="login-bottom-input"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                <label
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    color: "#334155",
                    textTransform: "uppercase",
                    letterSpacing: "0.8px",
                  }}
                >
                  Password *
                </label>
                <span style={{ fontSize: "11.5px", color: "#94a3b8", fontWeight: 600 }}>
                  Case sensitive
                </span>
              </div>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <span style={{ position: "absolute", left: "4px", color: "#94a3b8", display: "flex", pointerEvents: "none" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="login-bottom-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: "4px",
                    background: "transparent",
                    border: "none",
                    color: "#94a3b8",
                    cursor: "pointer",
                    padding: "6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div
                style={{
                  padding: "12px 16px",
                  borderRadius: "10px",
                  background: "#fef2f2",
                  border: "1.5px solid #fecaca",
                  color: "#dc2626",
                  fontSize: "13px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Adapted Uiverse Button by adamgiebl */}
            <button type="submit" disabled={loading} className="ugham-io-button">
              <span>{loading ? "Signing In..." : "Sign In"}</span>
              <div className="ugham-io-icon">
                <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M0 0h24v24H0z" fill="none"></path>
                  <path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor"></path>
                </svg>
              </div>
            </button>
          </form>

          {/* Action Links Footer */}
          <div style={{ marginTop: "24px", paddingTop: "18px", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <Link href="/register" style={{ color: "#475569", fontSize: "13px", textDecoration: "none", fontWeight: 600 }}>
              New here? <span style={{ color: "#7C3AED", fontWeight: 700 }}>Register Now →</span>
            </Link>
            <Link href="/college-login" style={{ color: "#7C3AED", fontSize: "13px", textDecoration: "none", fontWeight: 700 }}>
              College Portal Login →
            </Link>
          </div>
        </div>
      </div>

      {/* ── POPUP MODAL: UNREGISTERED USER ── */}
      {showUnregisteredModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(6px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            animation: "fadeIn 0.2s ease",
          }}
          onClick={() => setShowUnregisteredModal(false)}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "24px",
              padding: "36px 30px",
              maxWidth: "480px",
              width: "100%",
              textAlign: "center",
              boxShadow: "0 25px 60px rgba(0, 0, 0, 0.2)",
              border: "1.5px solid #e2e8f0",
              animation: "scaleUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Warning Icon Badge */}
            <div
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "50%",
                background: "rgba(245, 158, 11, 0.12)",
                border: "2px solid rgba(245, 158, 11, 0.3)",
                color: "#d97706",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 20px",
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </div>

            <h3
              style={{
                fontSize: "22px",
                fontWeight: 900,
                color: "#0f172a",
                margin: "0 0 12px 0",
                fontFamily: "'Outfit', sans-serif",
              }}
            >
              Kindly Register for Any One of the Events
            </h3>

            <p style={{ color: "#475569", fontSize: "14.5px", lineHeight: "1.6", margin: "0 0 24px 0", fontFamily: "'Inter', sans-serif" }}>
              No active squad registration was found for{" "}
              <strong style={{ color: "#0f172a", wordBreak: "break-all" }}>{unregisteredEmail}</strong>.
              <br />
              Please register your team for <strong>ShePitch Chennai Edition 2</strong>, <strong>ShePitch Coimbatore Edition</strong>, or <strong>HackPick 2026</strong> to generate your participant portal credentials and access competition rounds.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <Link
                href="/register"
                style={{
                  width: "100%",
                  height: "48px",
                  borderRadius: "12px",
                  fontSize: "14px",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  background: "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)",
                  color: "#ffffff",
                  textDecoration: "none",
                  boxShadow: "0 4px 18px rgba(124, 58, 237, 0.35)",
                  fontFamily: "'Outfit', sans-serif",
                }}
              >
                <span>Register for Events Hub</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </Link>

              <button
                type="button"
                onClick={() => setShowUnregisteredModal(false)}
                style={{
                  width: "100%",
                  height: "44px",
                  borderRadius: "12px",
                  fontSize: "13.5px",
                  fontWeight: 700,
                  border: "1.5px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  cursor: "pointer",
                  fontFamily: "'Inter', sans-serif",
                }}
              >
                Try Another Email
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
