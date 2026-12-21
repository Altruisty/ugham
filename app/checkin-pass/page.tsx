"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { UghamLoader } from "@/components/UghamLoader";

interface CheckinPassData {
  teamId: string;
  checkinId: string;
  teamName: string;
  eventName: string;
  collegeName: string;
  domain: string;
  attendanceCheckedIn: boolean;
  slotTime: string;
  juryName: string;
  roomName: string;
  tableNumber: string;
}

function CheckinPassInner() {
  const searchParams = useSearchParams();
  const teamId = searchParams.get("teamId") || "";
  const checkinId = searchParams.get("checkinId") || "";
  const [pass, setPass] = useState<CheckinPassData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!teamId && !checkinId) {
      setError("Missing team pass identifier.");
      setLoading(false);
      return;
    }
    const qs = teamId
      ? `teamId=${encodeURIComponent(teamId)}`
      : `checkinId=${encodeURIComponent(checkinId)}`;
    fetch(`/api/checkin-pass?${qs}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.pass) {
          setPass(data.pass);
        } else {
          setError(data.error || "Unable to load presentation pass.");
        }
      })
      .catch(() => setError("Connection error loading presentation pass."))
      .finally(() => setLoading(false));
  }, [teamId, checkinId]);

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff" }}>
        <UghamLoader size="lg" />
      </div>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "136px 16px 64px",
        background: "linear-gradient(135deg, #f8fafc 0%, #f3e8ff 50%, #eff6ff 100%)",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: "560px", margin: "0 auto" }}>
        {error || !pass ? (
          <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #fecaca", padding: "32px 24px", textAlign: "center" }}>
            <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "0 0 8px 0" }}>
              Presentation Pass Not Found
            </h1>
            <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 20px 0" }}>{error}</p>
            <Link href="/portal" className="btn-primary" style={{ padding: "10px 22px", borderRadius: "10px", textDecoration: "none" }}>
              Go to Student Portal
            </Link>
          </div>
        ) : (
          <div style={{ background: "#ffffff", borderRadius: "26px", border: "1.5px solid #e2e8f0", overflow: "hidden", boxShadow: "0 20px 50px rgba(15, 23, 42, 0.08)" }}>
            <div style={{ padding: "26px 24px", background: "linear-gradient(135deg, #1e1b4b 0%, #581c87 60%, #7C3AED 100%)", color: "#ffffff" }}>
              <div style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "#f0abfc", marginBottom: "6px" }}>
                OFFICIAL PRESENTATION CHECK-IN PASS
              </div>
              <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "28px", fontWeight: 900, margin: 0, lineHeight: 1.15 }}>
                {pass.teamName}
              </h1>
              <div style={{ fontSize: "14px", color: "#e2e8f0", marginTop: "6px", fontWeight: 600 }}>
                {pass.eventName} • {pass.domain}
              </div>
              <div style={{ marginTop: "14px", display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                <code style={{ fontSize: "12.5px", fontWeight: 800, padding: "5px 11px", borderRadius: "8px", background: "rgba(255,255,255,0.16)" }}>
                  Team ID: {pass.teamId}
                </code>
                <code style={{ fontSize: "12.5px", fontWeight: 800, padding: "5px 11px", borderRadius: "8px", background: "rgba(255,255,255,0.16)" }}>
                  Scan ID: {pass.checkinId}
                </code>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "5px 11px",
                    borderRadius: "999px",
                    background: pass.attendanceCheckedIn ? "#10b981" : "#f59e0b",
                    color: "#ffffff",
                  }}
                >
                  {pass.attendanceCheckedIn ? "Checked In Verified" : "Pending Venue Check-In"}
                </span>
              </div>
            </div>

            <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ fontSize: "12px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Presentation Schedule Allotment
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
                <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#f8fafc", border: "1.5px solid #e2e8f0" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", display: "block", marginBottom: "4px" }}>Time Slot</span>
                  <strong style={{ fontSize: "16px", color: "#0f172a" }}>{pass.slotTime || "To Be Announced"}</strong>
                </div>
                <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#f8fafc", border: "1.5px solid #e2e8f0" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", display: "block", marginBottom: "4px" }}>Jury Panel / Name</span>
                  <strong style={{ fontSize: "16px", color: "#0f172a" }}>{pass.juryName || "To Be Announced"}</strong>
                </div>
                <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#faf5ff", border: "1.5px solid #e9d5ff" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#7C3AED", display: "block", marginBottom: "4px" }}>Room / Hall Name</span>
                  <strong style={{ fontSize: "16px", color: "#5b21b6" }}>{pass.roomName || "To Be Announced"}</strong>
                </div>
                <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#fdf2f8", border: "1.5px solid #fbcfe8" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#db2777", display: "block", marginBottom: "4px" }}>Table Number</span>
                  <strong style={{ fontSize: "16px", color: "#9d174d" }}>{pass.tableNumber || "To Be Announced"}</strong>
                </div>
              </div>
              <div style={{ fontSize: "13px", color: "#64748b", paddingTop: "8px", borderTop: "1px solid #f1f5f9" }}>
                College: <strong style={{ color: "#0f172a" }}>{pass.collegeName}</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function CheckinPassPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff" }}>
          <UghamLoader size="lg" />
        </div>
      }
    >
      <CheckinPassInner />
    </Suspense>
  );
}
