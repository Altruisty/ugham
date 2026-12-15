"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function CollegeLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleCollegeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMessage("Please enter both your college username and access password.");
      return;
    }

    setLoading(true);
    setErrorMessage("");

    try {
      const res = await fetch("/api/college/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Invalid credentials for this institution.");
      }

      // Persist college auth session
      sessionStorage.setItem("ugham_college_user", JSON.stringify(data.college));
      router.push("/college-portal");
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to sign in. Please verify your institution credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "radial-gradient(circle at 50% 0%, rgba(124, 58, 237, 0.08) 0%, transparent 70%), #f8fafc",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "130px 20px 80px",
        position: "relative",
        boxSizing: "border-box",
      }}
    >
      <div className="login-two-col-shell">
        {/* Left Column: Institution Portal Branding */}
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
                fontSize: "clamp(28px, 3.6vw, 36px)",
                fontWeight: 900,
                color: "#ffffff",
                margin: "0 0 14px 0",
                letterSpacing: "-0.02em",
                lineHeight: 1.15,
                fontFamily: "'Outfit', sans-serif",
              }}
            >
              College Partner Portal
            </h1>
            <p
              style={{
                color: "rgba(255,255,255,0.84)",
                fontSize: "15px",
                lineHeight: 1.65,
                margin: 0,
              }}
            >
              Sign in with your official institution credentials to track registered student teams, round progress, verified certificates, and internship outcomes.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px", borderTop: "1px solid rgba(255,255,255,0.16)", paddingTop: "22px" }}>
            {[
              "Real-time student and team participation overview",
              "Direct access to student certificates & portfolio links",
              "Shortlisted finalists and internship tracking",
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

        {/* Right Column: Clean Bottom-Border College Login Form */}
        <div className="login-two-col-form">
          <div style={{ marginBottom: "24px" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", color: "#7C3AED", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
              Institution &amp; Campus Access
            </span>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Institution Sign In
            </h2>
          </div>

          {errorMessage && (
            <div
              style={{
                padding: "12px 16px",
                borderRadius: "10px",
                background: "rgba(239, 68, 68, 0.08)",
                border: "1.5px solid rgba(239, 68, 68, 0.25)",
                color: "#dc2626",
                fontSize: "13px",
                fontWeight: 700,
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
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

          <form onSubmit={handleCollegeLogin} style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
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
                College Username / Code *
              </label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <span style={{ position: "absolute", left: "4px", color: "#94a3b8", display: "flex", pointerEvents: "none" }}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"></path>
                    <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"></path>
                    <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"></path>
                    <path d="M10 6h4"></path>
                  </svg>
                </span>
                <input
                  type="text"
                  required
                  placeholder="e.g. iit-madras or dean@college.edu"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="login-bottom-input"
                />
              </div>
            </div>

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
                Portal Password *
              </label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <span style={{ position: "absolute", left: "4px", color: "#94a3b8", display: "flex", pointerEvents: "none" }}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Enter institution password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="login-bottom-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: "4px",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#94a3b8",
                    padding: "6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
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

            {/* Adapted Uiverse Button by adamgiebl */}
            <button type="submit" disabled={loading} className="ugham-io-button">
              <span>{loading ? "Signing In..." : "Sign In to Console"}</span>
              <div className="ugham-io-icon">
                <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M0 0h24v24H0z" fill="none"></path>
                  <path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor"></path>
                </svg>
              </div>
            </button>
          </form>

          <div
            style={{
              marginTop: "24px",
              paddingTop: "18px",
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
              fontSize: "13px",
              color: "#64748b",
            }}
          >
            <span>
              Help:{" "}
              <a href="mailto:ughambusiness@gmail.com" style={{ color: "#7C3AED", fontWeight: 700, textDecoration: "none" }}>
                ughambusiness@gmail.com
              </a>
            </span>
            <Link href="/login" style={{ fontSize: "13px", fontWeight: 700, color: "#7C3AED", textDecoration: "none" }}>
              ← Participant Login
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
