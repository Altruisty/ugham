"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

interface VolunteerSession {
  id: string;
  eventSlug: string;
  name: string;
  username: string;
  roleLabel?: string;
}

interface ScannedMember {
  name: string;
  email?: string;
  phone?: string;
  role?: string;
  department?: string;
  yearOfStudy?: string;
}

interface ScannedTeam {
  id: string;
  checkinId?: string;
  teamCode?: string;
  teamName: string;
  eventName: string;
  eventSlug: string;
  collegeName: string;
  domain?: string;
  yearOfStudy?: string;
  department?: string;
  attendanceCheckedIn: boolean;
  presentMembers: string[];
  members: ScannedMember[];
}

export default function VolunteerPortalPage() {
  const router = useRouter();
  const [session, setSession] = useState<VolunteerSession | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [manualCode, setManualCode] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState("");

  const [team, setTeam] = useState<ScannedTeam | null>(null);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  // Camera QR Scanner state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const [scannerActive, setScannerActive] = useState(false);
  const [scannerInfo, setScannerInfo] = useState("");

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("ugham_volunteer_session");
      if (!raw) {
        router.replace("/volunteer-login");
        return;
      }
      setSession(JSON.parse(raw));
      setAuthReady(true);
    } catch {
      router.replace("/volunteer-login");
    }
  }, [router]);

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScannerActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const lookupTeam = useCallback(async (codeValue: string) => {
    const q = codeValue.trim();
    if (!q) {
      setLookupError("Please scan a QR ticket or enter a Team ID / Check-In ID.");
      return;
    }
    setLookupError("");
    setSaveMsg("");
    setLookupBusy(true);
    try {
      const res = await fetch(`/api/volunteer/checkin?code=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!data.success || !data.team) {
        setTeam(null);
        setLookupError(data.error || "Team not found.");
      } else {
        setTeam(data.team);
        const existing = Array.isArray(data.team.presentMembers) ? data.team.presentMembers : [];
        if (existing.length > 0) {
          setSelectedMembers(existing);
        } else {
          setSelectedMembers([]);
        }
        stopCamera();
      }
    } catch {
      setLookupError("Failed to look up team. Check network connectivity.");
    } finally {
      setLookupBusy(false);
    }
  }, [stopCamera]);

  // Auto-load ?scan= query parameter if opened from QR link
  useEffect(() => {
    if (!authReady) return;
    const sp = new URLSearchParams(window.location.search);
    const scanParam = sp.get("scan") || sp.get("code");
    if (scanParam) {
      setManualCode(scanParam);
      void lookupTeam(scanParam);
    }
  }, [authReady, lookupTeam]);

  const startCamera = async () => {
    setScannerInfo("");
    setLookupError("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setScannerInfo("Camera access is not supported in this browser. Use the manual Team ID / Scan ID input below.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setScannerActive(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);

      const BD = (window as any).BarcodeDetector;
      if (!BD) {
        setScannerInfo("Camera opened, but automatic QR decoding (BarcodeDetector) is unavailable on this browser. Please enter the Scan ID / Team ID manually below.");
        return;
      }

      const detector = new BD({ formats: ["qr_code"] });
      scanTimerRef.current = window.setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            const val = String(codes[0].rawValue);
            setManualCode(val);
            void lookupTeam(val);
          }
        } catch {
          // Ignore single-frame decode errors
        }
      }, 450);
    } catch {
      setScannerInfo("Camera permission denied or unavailable. Use the manual Scan ID / Team ID lookup below.");
    }
  };

  const toggleMember = (memberName: string) => {
    setSelectedMembers((prev) =>
      prev.includes(memberName) ? prev.filter((n) => n !== memberName) : [...prev, memberName]
    );
  };

  const selectAllMembers = () => {
    if (!team) return;
    setSelectedMembers(team.members.map((m) => m.name));
  };

  const handleSaveAttendance = async () => {
    if (!team || saveBusy) return;
    setSaveBusy(true);
    setSaveMsg("");
    setLookupError("");
    try {
      const res = await fetch("/api/volunteer/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: team.id,
          presentMembers: selectedMembers,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setLookupError(data.error || "Failed to update attendance.");
      } else {
        setSaveMsg(data.message || "Students attendance updated live!");
        setTeam((prev) =>
          prev
            ? {
                ...prev,
                attendanceCheckedIn: selectedMembers.length > 0,
                presentMembers: [...selectedMembers],
              }
            : null
        );
      }
    } catch {
      setLookupError("Network error while updating attendance.");
    } finally {
      setSaveBusy(false);
    }
  };

  const handleLogout = () => {
    fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    stopCamera();
    sessionStorage.removeItem("ugham_volunteer_session");
    router.replace("/volunteer-login");
  };

  if (!authReady) {
    return (
      <main style={{ minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}>
        <div style={{ fontSize: "15px", fontWeight: 700, color: "#64748b" }}>Loading Volunteer Scanner Desk...</div>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)",
        padding: "110px 16px 60px",
      }}
    >
      <div style={{ maxWidth: "880px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>
        {/* Header Bar */}
        <div
          style={{
            background: "linear-gradient(135deg, #1e1b4b 0%, #4c1d95 60%, #701a75 100%)",
            borderRadius: "22px",
            padding: "24px 26px",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "14px",
          }}
        >
          <div>
            <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "#e9d5ff" }}>
              Volunteer Check-In Desk • {session?.roleLabel || "QR Scanner Volunteer"}
            </span>
            <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "26px", fontWeight: 900, margin: "4px 0 0" }}>
              Welcome, {session?.name}
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "rgba(255,255,255,0.82)" }}>
              Event Scope: <strong>{session?.eventSlug?.replace(/_/g, " ").toUpperCase()}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              padding: "10px 18px",
              borderRadius: "12px",
              border: "1.5px solid rgba(255,255,255,0.35)",
              background: "rgba(255,255,255,0.12)",
              color: "#ffffff",
              fontSize: "13px",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Logout
          </button>
        </div>

        {/* Scanner & Manual Lookup Card */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "22px",
            border: "1.5px solid #e2e8f0",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            boxShadow: "0 10px 30px rgba(15, 23, 42, 0.05)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
                Scan Student Attendance QR Ticket
              </h2>
              <p style={{ margin: "3px 0 0", fontSize: "13px", color: "#64748b" }}>
                Use camera scan or type the Team ID / Check-In Scan ID / Team Code.
              </p>
            </div>
            <button
              type="button"
              onClick={scannerActive ? stopCamera : () => void startCamera()}
              style={{
                padding: "10px 18px",
                borderRadius: "12px",
                border: "none",
                background: scannerActive
                  ? "#dc2626"
                  : "linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)",
                color: "#ffffff",
                fontSize: "13.5px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              {scannerActive ? "Stop Camera" : "Open Camera Scanner"}
            </button>
          </div>

          {scannerActive && (
            <div style={{ borderRadius: "16px", overflow: "hidden", background: "#0f172a", position: "relative", maxHeight: "340px" }}>
              <video ref={videoRef} playsInline muted style={{ width: "100%", height: "300px", objectFit: "cover", display: "block" }} />
              <div
                style={{
                  position: "absolute",
                  inset: "18%",
                  border: "2.5px dashed rgba(255,255,255,0.85)",
                  borderRadius: "16px",
                  pointerEvents: "none",
                }}
              />
            </div>
          )}

          {scannerInfo && (
            <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#eff6ff", border: "1.5px solid #bfdbfe", color: "#1e40af", fontSize: "13px", fontWeight: 600 }}>
              {scannerInfo}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void lookupTeam(manualCode);
            }}
            style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}
          >
            <input
              type="text"
              placeholder="Paste QR text, Scan ID (CHK-...), Team ID (UGH-...), or Team Code..."
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              style={{
                flex: "1 1 260px",
                padding: "12px 16px",
                borderRadius: "12px",
                border: "1.5px solid #cbd5e1",
                fontSize: "14px",
                outline: "none",
              }}
            />
            <button
              type="submit"
              disabled={lookupBusy}
              style={{
                padding: "12px 22px",
                borderRadius: "12px",
                border: "none",
                background: "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: 800,
                cursor: lookupBusy ? "wait" : "pointer",
              }}
            >
              {lookupBusy ? "Searching..." : "Find Squad →"}
            </button>
          </form>

          {lookupError && (
            <div style={{ padding: "12px 14px", borderRadius: "12px", background: "#fef2f2", border: "1.5px solid #fecaca", color: "#dc2626", fontSize: "13px", fontWeight: 700 }}>
              {lookupError}
            </div>
          )}
          {saveMsg && (
            <div style={{ padding: "12px 14px", borderRadius: "12px", background: "#ecfdf5", border: "1.5px solid #a7f3d0", color: "#065f46", fontSize: "13.5px", fontWeight: 800 }}>
              ✓ {saveMsg}
            </div>
          )}
        </div>

        {/* Matched Team & Student Checkboxes Card */}
        {team && (
          <div
            style={{
              background: "#ffffff",
              borderRadius: "22px",
              border: "2px solid #7C3AED",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              boxShadow: "0 16px 40px rgba(124, 58, 237, 0.1)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", borderBottom: "1px solid #f1f5f9", paddingBottom: "14px" }}>
              <div>
                <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "#7C3AED" }}>
                  {team.eventName}
                </span>
                <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "2px 0 4px" }}>
                  {team.teamName}
                </h3>
                <div style={{ fontSize: "13.5px", color: "#475569" }}>
                  {team.collegeName} • Team ID: <strong>{team.id}</strong> • Scan ID: <strong>{team.checkinId || "N/A"}</strong>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span
                  style={{
                    padding: "6px 12px",
                    borderRadius: "10px",
                    fontSize: "12px",
                    fontWeight: 800,
                    background: team.attendanceCheckedIn ? "#ecfdf5" : "#fef3c7",
                    color: team.attendanceCheckedIn ? "#059669" : "#b45309",
                  }}
                >
                  {team.attendanceCheckedIn
                    ? `${team.presentMembers.length} Entered Verified`
                    : "Pending Check-In"}
                </span>
                <button
                  type="button"
                  onClick={selectAllMembers}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "10px",
                    border: "1.5px solid #cbd5e1",
                    background: "#f8fafc",
                    color: "#334155",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Select All
                </button>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ fontSize: "12px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em", color: "#64748b" }}>
                Tick each student who has entered the venue ({selectedMembers.length} / {team.members.length} selected)
              </div>

              {team.members.map((m, idx) => {
                const isChecked = selectedMembers.includes(m.name);
                return (
                  <label
                    key={`${m.name}-${idx}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                      padding: "14px 16px",
                      borderRadius: "14px",
                      border: isChecked ? "2px solid #7C3AED" : "1.5px solid #e2e8f0",
                      background: isChecked ? "#faf5ff" : "#f8fafc",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleMember(m.name)}
                      style={{ width: "20px", height: "20px", accentColor: "#7C3AED", cursor: "pointer" }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <strong style={{ fontSize: "15.5px", color: "#0f172a" }}>{m.name}</strong>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            padding: "2px 8px",
                            borderRadius: "6px",
                            background: idx === 0 ? "#ede9fe" : "#e2e8f0",
                            color: idx === 0 ? "#6d28d9" : "#475569",
                          }}
                        >
                          {m.role || (idx === 0 ? "Leader" : "Member")}
                        </span>
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#64748b", marginTop: "2px" }}>
                        {m.email || "No email"} {m.phone ? `• ${m.phone}` : ""}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", paddingTop: "6px" }}>
              <button
                type="button"
                disabled={saveBusy}
                onClick={() => void handleSaveAttendance()}
                style={{
                  flex: "1 1 220px",
                  height: "48px",
                  borderRadius: "12px",
                  border: "none",
                  background: "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)",
                  color: "#ffffff",
                  fontSize: "14.5px",
                  fontWeight: 800,
                  cursor: saveBusy ? "wait" : "pointer",
                  boxShadow: "0 10px 24px rgba(124, 58, 237, 0.25)",
                }}
              >
                {saveBusy ? "Saving Attendance..." : "Update Students Entered →"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTeam(null);
                  setManualCode("");
                  setSaveMsg("");
                }}
                style={{
                  height: "48px",
                  padding: "0 20px",
                  borderRadius: "12px",
                  border: "1.5px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  fontSize: "13.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Scan Next Team
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
