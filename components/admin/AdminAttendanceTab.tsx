"use client";

/*
 * Animated checkbox visual adapted from Uiverse.io (MIT License)
 * Scoped & themed to UGHAM event colors (#2563EB HackPick Blue / #9333EA ShePitch Violet+Pink).
 */

import { useState } from "react";
import type { RegistrationRecord } from "@/lib/db";

interface AdminAttendanceTabProps {
  scopeTitle: string;
  accentHex: string;
  accentGrad: string;
  registrations: RegistrationRecord[];
  updatingTeamId: string | null;
  onUpdateTeamStatus: (id: string, updates: Partial<RegistrationRecord>) => Promise<void>;
}

export default function AdminAttendanceTab({
  scopeTitle,
  accentHex,
  accentGrad,
  registrations,
  updatingTeamId,
  onUpdateTeamStatus,
}: AdminAttendanceTabProps) {
  const [search, setSearch] = useState("");
  const activeRegs = registrations.filter((r) => r.refund_status !== "refunded");
  const filtered = activeRegs.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.team_name.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q) ||
      (r.checkin_id || "").toLowerCase().includes(q) ||
      r.college_name.toLowerCase().includes(q)
    );
  });

  const checkedCount = activeRegs.filter((r) => r.attendance_checked_in).length;

  return (
    <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
            Venue Attendance Check-In — {scopeTitle}
          </h3>
          <p style={{ margin: "3px 0 0", fontSize: "13px", color: "#64748b" }}>
            Check off teams as they report at the venue desk. Verified: <strong style={{ color: accentHex }}>{checkedCount} / {activeRegs.length}</strong> teams.
          </p>
        </div>
        <input
          type="text"
          className="admin-studio-input"
          placeholder="Search team, scan ID, college..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: "280px" }}
        />
      </div>

      {filtered.length === 0 ? (
        <div style={{ padding: "36px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "14px", border: "1.5px dashed #cbd5e1" }}>
          No teams found matching your search.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {filtered.map((team) => {
            const checked = Boolean(team.attendance_checked_in);
            const isBusy = updatingTeamId === team.id;
            return (
              <div
                key={team.id}
                style={{
                  padding: "16px 20px",
                  borderRadius: "16px",
                  border: checked ? `2px solid ${accentHex}` : "1.5px solid #e2e8f0",
                  background: checked ? `${accentHex}0D` : "#f8fafc",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "14px",
                  transition: "all 0.25s ease",
                }}
              >
                <div style={{ flex: "1 1 240px", minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "17px", color: "#0f172a" }}>{team.team_name}</strong>
                    <code style={{ fontSize: "11px", fontWeight: 800, color: accentHex, background: "#ffffff", border: "1px solid #e2e8f0", padding: "2px 8px", borderRadius: "6px" }}>
                      {team.checkin_id || `CHK-${team.id.slice(-8)}`}
                    </code>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>({team.id})</span>
                  </div>
                  <div style={{ fontSize: "13px", color: "#475569", marginTop: "4px" }}>
                    {team.college_name} • Leader: <strong>{team.leader_name}</strong> • {team.team_size} Members
                  </div>
                  {checked && team.attendance_checked_in_at && (
                    <div style={{ fontSize: "11.5px", color: accentHex, fontWeight: 700, marginTop: "3px" }}>
                      ✓ Checked in at {new Date(team.attendance_checked_in_at).toLocaleString("en-IN")}
                    </div>
                  )}
                </div>

                {/* Uiverse-styled animated SVG checkbox in event theme */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  disabled={isBusy}
                  onClick={() =>
                    void onUpdateTeamStatus(team.id, {
                      attendance_checked_in: !checked,
                      attendance_checked_in_at: !checked ? new Date().toISOString() : "",
                    })
                  }
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "10px 18px",
                    borderRadius: "12px",
                    border: checked ? "none" : "2px solid #cbd5e1",
                    background: checked ? accentGrad : "#ffffff",
                    color: checked ? "#ffffff" : "#334155",
                    fontSize: "13.5px",
                    fontWeight: 800,
                    cursor: isBusy ? "wait" : "pointer",
                    transition: "all 0.28s cubic-bezier(0.34, 1.56, 0.64, 1)",
                    boxShadow: checked ? `0 8px 20px ${accentHex}38` : "0 2px 6px rgba(15,23,42,0.04)",
                  }}
                >
                  <span
                    style={{
                      width: "22px",
                      height: "22px",
                      borderRadius: "7px",
                      border: checked ? "2px solid #ffffff" : `2px solid ${accentHex}`,
                      background: checked ? "rgba(255,255,255,0.22)" : "#ffffff",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "transform 0.25s ease",
                      transform: checked ? "scale(1.08)" : "scale(1)",
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={checked ? "#ffffff" : accentHex}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{
                        strokeDasharray: 28,
                        strokeDashoffset: checked ? 0 : 28,
                        transition: "stroke-dashoffset 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  <span>{checked ? "Checked In" : "Mark Present"}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
