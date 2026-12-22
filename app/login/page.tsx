"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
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

  // Forgot Password (OTP via Resend) Inline State
  const [mounted, setMounted] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [fpStep, setFpStep] = useState<1 | 2 | 3 | 4>(1);
  const [fpEmail, setFpEmail] = useState("");
  const [fpOtp, setFpOtp] = useState("");
  const [fpNewPass, setFpNewPass] = useState("");
  const [fpConfirmPass, setFpConfirmPass] = useState("");
  const [fpBusy, setFpBusy] = useState(false);
  const [fpError, setFpError] = useState("");
  const [fpMsg, setFpMsg] = useState("");

  // Student Sign Up (Inline Form + Real-Time Validation + OTP Verification)
  const [showSignup, setShowSignup] = useState(false);
  const [suStep, setSuStep] = useState<1 | 2>(1);
  const [suName, setSuName] = useState("");
  const [suEmail, setSuEmail] = useState("");
  const [suPass, setSuPass] = useState("");
  const [suConfirmPass, setSuConfirmPass] = useState("");
  const [showSuPass, setShowSuPass] = useState(false);
  const [showSuConfirmPass, setShowSuConfirmPass] = useState(false);
  const [suOtp, setSuOtp] = useState("");
  const [suBusy, setSuBusy] = useState(false);
  const [suError, setSuError] = useState("");
  const [suMsg, setSuMsg] = useState("");
  const [suEmailExists, setSuEmailExists] = useState(false);
  const [suCheckingEmail, setSuCheckingEmail] = useState(false);

  const isSuNameValid = suName.trim().length >= 2;
  const isSuEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(suEmail.trim());
  const isSuPassValid = suPass.trim().length >= 6;
  const isSuMatchValid = suConfirmPass.length > 0 && suPass === suConfirmPass;
  const isSignupReady =
    isSuNameValid &&
    isSuEmailValid &&
    !suEmailExists &&
    !suCheckingEmail &&
    isSuPassValid &&
    isSuMatchValid;

  useEffect(() => {
    const clean = suEmail.trim().toLowerCase();
    if (!showSignup || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setSuEmailExists(false);
      setSuCheckingEmail(false);
      return;
    }
    let cancelled = false;
    setSuCheckingEmail(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/portal/auth/signup?email=${encodeURIComponent(clean)}`);
        const data = await res.json();
        if (!cancelled) {
          setSuEmailExists(Boolean(data?.exists));
        }
      } catch {
        if (!cancelled) setSuEmailExists(false);
      } finally {
        if (!cancelled) setSuCheckingEmail(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [suEmail, showSignup]);

  const handleSuSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignupReady || suBusy) return;
    setSuError("");
    setSuMsg("");
    setSuBusy(true);
    try {
      const res = await fetch("/api/portal/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send-otp",
          name: suName.trim(),
          email: suEmail.trim(),
          password: suPass.trim(),
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setSuError(data.error || "Failed to send signup OTP.");
      } else {
        setSuMsg(data.message || "6-digit OTP sent to your email!");
        setSuStep(2);
      }
    } catch {
      setSuError("Network error while sending OTP.");
    } finally {
      setSuBusy(false);
    }
  };

  const handleSuVerifyAndCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (suOtp.trim().length < 6 || suBusy) return;
    setSuError("");
    setSuMsg("");
    setSuBusy(true);
    try {
      const res = await fetch("/api/portal/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify-and-create",
          name: suName.trim(),
          email: suEmail.trim(),
          password: suPass.trim(),
          otp: suOtp.trim(),
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setSuError(data.error || "Invalid or expired OTP.");
      } else {
        sessionStorage.setItem("ugham_portal_user", JSON.stringify(data.user));
        sessionStorage.removeItem("ugham_needs_pw_change");
        window.dispatchEvent(new Event("ugham_auth_change"));
        setSuMsg("Email verified! Credentials sent to your email. Redirecting to dashboard...");
        setTimeout(() => {
          window.location.href = "/portal";
        }, 700);
      }
    } catch {
      setSuError("Network error while verifying OTP.");
    } finally {
      setSuBusy(false);
    }
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  const resetForgotState = (prefillEmail?: string) => {
    setFpStep(1);
    setFpEmail(prefillEmail ?? username.trim());
    setFpOtp("");
    setFpNewPass("");
    setFpConfirmPass("");
    setFpError("");
    setFpMsg("");
    setFpBusy(false);
  };

  const handleFpSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpError("");
    setFpMsg("");
    const clean = fpEmail.trim();
    if (!clean || !clean.includes("@")) {
      setFpError("Please enter a valid registered email address.");
      return;
    }
    setFpBusy(true);
    try {
      const res = await fetch("/api/portal/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", email: clean }),
      });
      const data = await res.json();
      if (!data.success) {
        setFpError(data.error || "Could not send OTP.");
      } else {
        setFpMsg(data.message || "OTP sent to your registered email.");
        setFpStep(2);
      }
    } catch {
      setFpError("Network error while sending OTP.");
    } finally {
      setFpBusy(false);
    }
  };

  const handleFpVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpError("");
    setFpMsg("");
    if (fpOtp.trim().length < 6) {
      setFpError("Please enter the full 6-digit OTP.");
      return;
    }
    setFpBusy(true);
    try {
      const res = await fetch("/api/portal/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", email: fpEmail.trim(), otp: fpOtp.trim() }),
      });
      const data = await res.json();
      if (!data.success) {
        setFpError(data.error || "Invalid or expired OTP.");
      } else {
        setFpMsg(data.message || "OTP verified! Set your new password below.");
        setFpStep(3);
      }
    } catch {
      setFpError("Network error while verifying OTP.");
    } finally {
      setFpBusy(false);
    }
  };

  const handleFpResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpError("");
    setFpMsg("");
    if (fpNewPass.trim().length < 6) {
      setFpError("New password must be at least 6 characters long.");
      return;
    }
    if (fpNewPass !== fpConfirmPass) {
      setFpError("Passwords do not match.");
      return;
    }
    setFpBusy(true);
    try {
      const res = await fetch("/api/portal/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset",
          email: fpEmail.trim(),
          otp: fpOtp.trim(),
          newPassword: fpNewPass.trim(),
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setFpError(data.error || "Failed to update password.");
      } else {
        setFpMsg(data.message || "Password updated! You can now sign in.");
        setUsername(fpEmail.trim());
        setPassword("");
        setFpStep(4);
      }
    } catch {
      setFpError("Network error while resetting password.");
    } finally {
      setFpBusy(false);
    }
  };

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
          if (data.needsPasswordChange) {
            sessionStorage.setItem("ugham_needs_pw_change", "1");
          } else {
            sessionStorage.removeItem("ugham_needs_pw_change");
          }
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

        {/* Right Column: Clean Bottom-Border Form OR Inline Forgot Password OR Inline Sign Up */}
        <div className="login-two-col-form">
          {showSignup ? (
            <div>
              <button
                type="button"
                onClick={() => {
                  setShowSignup(false);
                  setSuStep(1);
                  setSuError("");
                  setSuMsg("");
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  marginBottom: "14px",
                  color: "#7C3AED",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                ← Back to Account Login
              </button>

              <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", color: "#7C3AED", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                New Student Account • Step {suStep} of 2
              </span>
              <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 800, color: "#0f172a", margin: "0 0 8px" }}>
                {suStep === 1 ? "Create Your Account" : "Verify Your Email (OTP)"}
              </h2>
              <p style={{ fontSize: "13.5px", color: "#64748b", margin: "0 0 18px", lineHeight: 1.5 }}>
                {suStep === 1
                  ? "Fill all fields below. Your Sign Up button unlocks automatically once everything is valid."
                  : `Enter the 6-digit OTP sent to ${suEmail}. Once verified, we email your username & password and take you to the dashboard.`}
              </p>

              {suError && (
                <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#fef2f2", border: "1.5px solid #fecaca", color: "#dc2626", fontSize: "13px", fontWeight: 700, marginBottom: "12px" }}>
                  {suError}
                </div>
              )}
              {suMsg && (
                <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#f5edff", border: "1.5px solid #e5ccff", color: "#5b21b6", fontSize: "13px", fontWeight: 700, marginBottom: "12px" }}>
                  {suMsg}
                </div>
              )}

              {suStep === 1 ? (
                <form onSubmit={handleSuSendOtp} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "4px" }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="Enter your full name"
                      value={suName}
                      onChange={(e) => setSuName(e.target.value)}
                      disabled={suBusy}
                      className="login-bottom-input"
                      style={{ paddingLeft: "8px" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "4px" }}>
                      Email Address *
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. student@college.edu"
                      value={suEmail}
                      onChange={(e) => setSuEmail(e.target.value)}
                      disabled={suBusy}
                      className="login-bottom-input"
                      style={{ paddingLeft: "8px", borderBottomColor: suEmailExists ? "#dc2626" : undefined }}
                    />
                    {suCheckingEmail && (
                      <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "4px", fontWeight: 600 }}>
                        Checking email availability...
                      </div>
                    )}
                    {suEmailExists && !suCheckingEmail && (
                      <div style={{ fontSize: "12px", color: "#dc2626", marginTop: "4px", fontWeight: 700 }}>
                        This email is already registered. Please Sign In instead.
                      </div>
                    )}
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "4px" }}>
                      Password *
                    </label>
                    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                      <input
                        type={showSuPass ? "text" : "password"}
                        placeholder="Minimum 6 characters"
                        value={suPass}
                        onChange={(e) => setSuPass(e.target.value)}
                        disabled={suBusy}
                        className="login-bottom-input"
                        style={{ paddingLeft: "8px", paddingRight: "38px" }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSuPass((v) => !v)}
                        aria-label={showSuPass ? "Hide password" : "Show password"}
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
                      >
                        {showSuPass ? (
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
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "4px" }}>
                      Confirm Password *
                    </label>
                    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                      <input
                        type={showSuConfirmPass ? "text" : "password"}
                        placeholder="Re-enter your password"
                        value={suConfirmPass}
                        onChange={(e) => setSuConfirmPass(e.target.value)}
                        disabled={suBusy}
                        className="login-bottom-input"
                        style={{ paddingLeft: "8px", paddingRight: "38px" }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSuConfirmPass((v) => !v)}
                        aria-label={showSuConfirmPass ? "Hide confirm password" : "Show confirm password"}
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
                      >
                        {showSuConfirmPass ? (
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

                  {/* Real-time Validation Checklist */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 10px", padding: "10px 12px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "11.5px", fontWeight: 700 }}>
                    <span style={{ color: isSuNameValid ? "#059669" : "#94a3b8" }}>{isSuNameValid ? "✓" : "○"} Name entered</span>
                    <span style={{ color: isSuEmailValid && !suEmailExists ? "#059669" : suEmailExists ? "#dc2626" : "#94a3b8" }}>
                      {suEmailExists ? "✕ Email already used" : isSuEmailValid ? "✓ Available email" : "○ Valid email"}
                    </span>
                    <span style={{ color: isSuPassValid ? "#059669" : "#94a3b8" }}>{isSuPassValid ? "✓" : "○"} 6+ chars password</span>
                    <span style={{ color: isSuMatchValid ? "#059669" : "#94a3b8" }}>{isSuMatchValid ? "✓" : "○"} Passwords match</span>
                  </div>

                  <button
                    type="submit"
                    disabled={!isSignupReady || suBusy}
                    className="ugham-io-button"
                    style={{
                      opacity: !isSignupReady || suBusy ? 0.45 : 1,
                      cursor: !isSignupReady || suBusy ? "not-allowed" : "pointer",
                    }}
                  >
                    <span>{suBusy ? "Sending OTP..." : "Sign Up"}</span>
                    <div className="ugham-io-icon">
                      <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0 0h24v24H0z" fill="none"></path>
                        <path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor"></path>
                      </svg>
                    </div>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSuVerifyAndCreate} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="Enter 6-digit OTP"
                    value={suOtp}
                    onChange={(e) => setSuOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    disabled={suBusy}
                    style={{
                      width: "100%",
                      padding: "14px",
                      borderRadius: "12px",
                      border: "2px solid #e5ccff",
                      background: "#fcf9ff",
                      color: "#350080",
                      fontSize: "24px",
                      fontWeight: 900,
                      textAlign: "center",
                      letterSpacing: "0.4em",
                      outline: "none",
                      fontFamily: "'Inter', monospace",
                    }}
                  />
                  <button
                    type="submit"
                    disabled={suOtp.trim().length < 6 || suBusy}
                    className="ugham-io-button"
                    style={{ opacity: suOtp.trim().length < 6 || suBusy ? 0.5 : 1 }}
                  >
                    <span>{suBusy ? "Verifying..." : "Verify OTP & Create Account"}</span>
                    <div className="ugham-io-icon">
                      <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0 0h24v24H0z" fill="none"></path>
                        <path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor"></path>
                      </svg>
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={suBusy}
                    onClick={() => void handleSuSendOtp({ preventDefault: () => {} } as React.FormEvent)}
                    style={{ background: "transparent", border: "none", color: "#7C3AED", fontWeight: 700, fontSize: "13px", cursor: "pointer" }}
                  >
                    Resend OTP
                  </button>
                </form>
              )}
            </div>
          ) : showForgotModal ? (
            <div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  marginBottom: "14px",
                  color: "#7C3AED",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                ← Back to Account Login
              </button>

              <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", color: "#7C3AED", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                OTP Email Verification • Step {Math.min(fpStep, 3)} of 3
              </span>
              <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 800, color: "#0f172a", margin: "0 0 8px" }}>
                {fpStep === 1 && "Reset Your Password"}
                {fpStep === 2 && "Enter 6-Digit OTP"}
                {fpStep === 3 && "Create New Password"}
                {fpStep === 4 && "Password Updated!"}
              </h2>
              <p style={{ fontSize: "13.5px", color: "#64748b", margin: "0 0 18px", lineHeight: 1.55 }}>
                {fpStep === 1 && "Enter your registered email address. We will send a 6-digit OTP to verify your identity."}
                {fpStep === 2 && `Enter the 6-digit verification code sent to ${fpEmail}. Valid for 10 minutes.`}
                {fpStep === 3 && "Choose a new password (minimum 6 characters) for your account."}
                {fpStep === 4 && "Your password has been updated securely. You can now sign in with your new password."}
              </p>

              {fpStep < 4 && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", marginBottom: "18px" }}>
                  {[1, 2, 3].map((s) => (
                    <div
                      key={s}
                      style={{
                        height: "5px",
                        borderRadius: "4px",
                        background: fpStep >= s ? "linear-gradient(90deg, #6200EA, #C000D8)" : "#e2e8f0",
                        transition: "all 0.25s ease",
                      }}
                    />
                  ))}
                </div>
              )}

              {fpError && (
                <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#fef2f2", border: "1.5px solid #fecaca", color: "#dc2626", fontSize: "13px", fontWeight: 700, marginBottom: "14px" }}>
                  {fpError}
                </div>
              )}
              {fpMsg && (
                <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#f5edff", border: "1.5px solid #e5ccff", color: "#5b21b6", fontSize: "13px", fontWeight: 700, marginBottom: "14px" }}>
                  {fpMsg}
                </div>
              )}

              {fpStep === 1 && (
                <form onSubmit={handleFpSendOtp} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "6px" }}>
                      Registered Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. member@example.com"
                      value={fpEmail}
                      onChange={(e) => setFpEmail(e.target.value)}
                      disabled={fpBusy}
                      className="login-bottom-input"
                      style={{ paddingLeft: "8px" }}
                    />
                  </div>
                  <button type="submit" disabled={fpBusy} className="ugham-io-button">
                    <span>{fpBusy ? "Sending OTP..." : "Send OTP"}</span>
                    <div className="ugham-io-icon">
                      <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0 0h24v24H0z" fill="none"></path>
                        <path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor"></path>
                      </svg>
                    </div>
                  </button>
                </form>
              )}

              {fpStep === 2 && (
                <form onSubmit={handleFpVerifyOtp} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="Enter 6-digit OTP"
                    value={fpOtp}
                    onChange={(e) => setFpOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    disabled={fpBusy}
                    style={{
                      width: "100%",
                      padding: "14px",
                      borderRadius: "12px",
                      border: "2px solid #e5ccff",
                      background: "#fcf9ff",
                      color: "#350080",
                      fontSize: "24px",
                      fontWeight: 900,
                      textAlign: "center",
                      letterSpacing: "0.4em",
                      outline: "none",
                      fontFamily: "'Inter', monospace",
                    }}
                  />
                  <button type="submit" disabled={fpBusy} className="ugham-io-button">
                    <span>{fpBusy ? "Verifying..." : "Verify OTP"}</span>
                    <div className="ugham-io-icon">
                      <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0 0h24v24H0z" fill="none"></path>
                        <path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor"></path>
                      </svg>
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={fpBusy}
                    onClick={() => void handleFpSendOtp({ preventDefault: () => {} } as React.FormEvent)}
                    style={{ background: "transparent", border: "none", color: "#7C3AED", fontWeight: 700, fontSize: "13px", cursor: "pointer" }}
                  >
                    Resend OTP
                  </button>
                </form>
              )}

              {fpStep === 3 && (
                <form onSubmit={handleFpResetPassword} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "6px" }}>
                      New Password *
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Minimum 6 characters"
                      value={fpNewPass}
                      onChange={(e) => setFpNewPass(e.target.value)}
                      disabled={fpBusy}
                      className="login-bottom-input"
                      style={{ paddingLeft: "8px" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "6px" }}>
                      Confirm New Password *
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Re-enter new password"
                      value={fpConfirmPass}
                      onChange={(e) => setFpConfirmPass(e.target.value)}
                      disabled={fpBusy}
                      className="login-bottom-input"
                      style={{ paddingLeft: "8px" }}
                    />
                  </div>
                  <button type="submit" disabled={fpBusy} className="ugham-io-button">
                    <span>{fpBusy ? "Updating..." : "Save New Password"}</span>
                    <div className="ugham-io-icon">
                      <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0 0h24v24H0z" fill="none"></path>
                        <path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor"></path>
                      </svg>
                    </div>
                  </button>
                </form>
              )}

              {fpStep === 4 && (
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="ugham-io-button"
                >
                  <span>Back to Sign In</span>
                  <div className="ugham-io-icon">
                    <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path d="M0 0h24v24H0z" fill="none"></path>
                      <path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor"></path>
                    </svg>
                  </div>
                </button>
              )}
            </div>
          ) : (
            <>
          <div style={{ marginBottom: "24px" }}>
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
                <button
                  type="button"
                  onClick={() => {
                    resetForgotState();
                    setShowForgotModal(true);
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    fontSize: "12px",
                    color: "#7C3AED",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Forgot Password?
                </button>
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

          {/* Prominent Big Sign Up CTA + Aligned Action Grid */}
          <div style={{ marginTop: "22px", paddingTop: "20px", borderTop: "1px solid #ede9fe", display: "flex", flexDirection: "column", gap: "12px" }}>
            <button
              type="button"
              onClick={() => {
                setShowSignup(true);
                setSuStep(1);
                setSuError("");
                setSuMsg("");
              }}
              style={{
                width: "100%",
                height: "48px",
                borderRadius: "14px",
                background: "linear-gradient(135deg, #f5edff 0%, #fae8ff 100%)",
                border: "1.5px solid #c084fc",
                color: "#6b21a8",
                fontSize: "14.5px",
                fontWeight: 800,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                fontFamily: "'Outfit', sans-serif",
                transition: "all 0.2s ease",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="8.5" cy="7" r="4"></circle>
                <line x1="20" y1="8" x2="20" y2="14"></line>
                <line x1="23" y1="11" x2="17" y2="11"></line>
              </svg>
              <span>Create Student Account (Sign Up)</span>
            </button>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px" }}>
              <Link
                href="/register"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "5px",
                  padding: "10px 6px",
                  borderRadius: "12px",
                  border: "1.5px solid #e2e8f0",
                  background: "#f8fafc",
                  color: "#475569",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  textDecoration: "none",
                  textAlign: "center",
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
                <span>Register Team</span>
              </Link>
              <Link
                href="/volunteer-login"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "5px",
                  padding: "10px 6px",
                  borderRadius: "12px",
                  border: "1.5px solid #e2e8f0",
                  background: "#f8fafc",
                  color: "#475569",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  textDecoration: "none",
                  textAlign: "center",
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7"></rect>
                  <rect x="14" y="3" width="7" height="7"></rect>
                  <rect x="3" y="14" width="7" height="7"></rect>
                  <path d="M14 14h3v3h-3z"></path>
                </svg>
                <span>Volunteer Login</span>
              </Link>
              <Link
                href="/college-login"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "5px",
                  padding: "10px 6px",
                  borderRadius: "12px",
                  border: "1.5px solid #e2e8f0",
                  background: "#f8fafc",
                  color: "#475569",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  textDecoration: "none",
                  textAlign: "center",
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 21h18"></path>
                  <path d="M5 21V7l8-4v18"></path>
                  <path d="M19 21V11l-6-4"></path>
                </svg>
                <span>College Portal</span>
              </Link>
            </div>
          </div>
            </>
          )}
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
