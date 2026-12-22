"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import AdminPagination from "@/components/admin/AdminPagination";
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
  const [mounted, setMounted] = useState(false);
  const [subTab, setSubTab] = useState<"entered" | "not_entered">("entered");
  const [search, setSearch] = useState("");
  const [selectedTeam, setSelectedTeam] = useState<RegistrationRecord | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 4;

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeRegs = registrations.filter((r) => r.refund_status !== "refunded");
  const enteredTeams = activeRegs.filter(
    (r) => r.attendance_checked_in || (Array.isArray(r.present_members) && r.present_members.length > 0)
  );
  const notEnteredTeams = activeRegs.filter(
    (r) => !r.attendance_checked_in && (!Array.isArray(r.present_members) || r.present_members.length === 0)
  );

  const listSource = subTab === "entered" ? enteredTeams : notEnteredTeams;
  const filtered = listSource.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.team_name.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q) ||
      (r.checkin_id || "").toLowerCase().includes(q) ||
      r.college_name.toLowerCase().includes(q) ||
      r.leader_name.toLowerCase().includes(q)
    );
  });

  const liveSelected = selectedTeam
    ? activeRegs.find((r) => r.id === selectedTeam.id) || selectedTeam
    : null;

  return (
    <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
            Venue Attendance Check-In — {scopeTitle}
          </h3>
          <p style={{ margin: "3px 0 0", fontSize: "13px", color: "#64748b" }}>
            Synced live from Volunteer QR Scanner Portal. Entered: <strong style={{ color: "#059669" }}>{enteredTeams.length}</strong> • Not Entered: <strong style={{ color: "#d97706" }}>{notEnteredTeams.length}</strong>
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

      {/* Two Sections: Teams Entered | Not Entered */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", borderBottom: "1px solid #e2e8f0", paddingBottom: "12px" }}>
        <button
          type="button"
          onClick={() => { setSubTab("entered"); setPage(1); }}
          style={{
            padding: "10px 20px",
            borderRadius: "12px",
            border: subTab === "entered" ? "none" : "1.5px solid #cbd5e1",
            background: subTab === "entered" ? "linear-gradient(135deg, #059669 0%, #10b981 100%)" : "#f8fafc",
            color: subTab === "entered" ? "#ffffff" : "#334155",
            fontSize: "13.5px",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          Teams Entered ({enteredTeams.length})
        </button>
        <button
          type="button"
          onClick={() => { setSubTab("not_entered"); setPage(1); }}
          style={{
            padding: "10px 20px",
            borderRadius: "12px",
            border: subTab === "not_entered" ? "none" : "1.5px solid #cbd5e1",
            background: subTab === "not_entered" ? accentGrad : "#f8fafc",
            color: subTab === "not_entered" ? "#ffffff" : "#334155",
            fontSize: "13.5px",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          Not Entered ({notEnteredTeams.length})
        </button>
      </div>

      {filtered.length === 0 ? (
        <div style={{ padding: "36px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "14px", border: "1.5px dashed #cbd5e1" }}>
          {subTab === "entered"
            ? "No teams have checked in via Volunteer Scanner yet."
            : "Every registered squad has entered the venue!"}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "14px" }}>
          {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((team) => {
            const checked = Boolean(team.attendance_checked_in);
            const presentList = Array.isArray(team.present_members) ? team.present_members : [];
            const members = Array.isArray(team.members) && team.members.length > 0
              ? team.members
              : [{ name: team.leader_name, email: team.leader_email, phone: team.mobile, role: "Leader" as const }];
            const isBusy = updatingTeamId === team.id;

            return (
              <div
                key={team.id}
                style={{
                  padding: "18px 20px",
                  borderRadius: "18px",
                  border: checked ? "2px solid #10b981" : "1.5px solid #e2e8f0",
                  background: checked ? "#ecfdf5" : "#f8fafc",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                    <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", color: "#0f172a" }}>
                      {team.team_name}
                    </strong>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 800,
                        padding: "3px 9px",
                        borderRadius: "999px",
                        background: checked ? "#dcfce7" : "#fef3c7",
                        color: checked ? "#15803d" : "#b45309",
                      }}
                    >
                      {checked ? `${presentList.length || members.length}/${members.length} Entered` : "Not Entered"}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "6px", flexWrap: "wrap" }}>
                    <code style={{ fontSize: "11px", fontWeight: 800, color: accentHex, background: "#ffffff", border: "1px solid #e2e8f0", padding: "2px 8px", borderRadius: "6px" }}>
                      {team.checkin_id || `CHK-${team.id.slice(-8)}`}
                    </code>
                    <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#64748b" }}>{team.id}</span>
                  </div>

                  <div style={{ fontSize: "13px", color: "#475569", marginTop: "8px" }}>
                    {team.college_name}
                    <br />
                    Leader: <strong>{team.leader_name}</strong> • {members.length} Members
                  </div>

                  {checked && team.attendance_checked_in_at && (
                    <div style={{ fontSize: "11.5px", color: "#059669", fontWeight: 700, marginTop: "6px" }}>
                      ✓ Checked in: {new Date(team.attendance_checked_in_at).toLocaleString("en-IN")}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setSelectedTeam(team)}
                    style={{
                      flex: "1 1 160px",
                      padding: "10px 14px",
                      borderRadius: "10px",
                      border: "none",
                      background: accentGrad,
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    View Students Details →
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      void onUpdateTeamStatus(team.id, {
                        attendance_checked_in: !checked,
                        attendance_checked_in_at: !checked ? new Date().toISOString() : "",
                        present_members: !checked ? members.map((m) => m.name) : [],
                      })
                    }
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "1.5px solid #cbd5e1",
                      background: "#ffffff",
                      color: checked ? "#dc2626" : "#059669",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: isBusy ? "wait" : "pointer",
                    }}
                  >
                    {checked ? "Reset" : "Mark All"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <AdminPagination
        currentPage={page}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        accentGrad={accentGrad}
        accentHex={accentHex}
      />

      {/* Centered Blurred Modal: Full Students Details */}
      {mounted && liveSelected && createPortal(
        <div
          onClick={() => setSelectedTeam(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "740px",
              maxHeight: "88vh",
              background: "#ffffff",
              borderRadius: "24px",
              boxShadow: "0 28px 70px rgba(15, 23, 42, 0.34)",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ padding: "22px 26px", background: accentGrad, color: "#ffffff", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
              <div>
                <span style={{ fontSize: "10.5px", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.9 }}>
                  Attendance Roster • {liveSelected.id}
                </span>
                <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 900, margin: "4px 0 0" }}>
                  {liveSelected.team_name}
                </h3>
                <div style={{ fontSize: "13px", opacity: 0.92, marginTop: "3px" }}>
                  {liveSelected.college_name} • Scan ID: <strong>{liveSelected.checkin_id || `CHK-${liveSelected.id.slice(-8)}`}</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTeam(null)}
                style={{ background: "rgba(255,255,255,0.22)", border: "none", color: "#ffffff", borderRadius: "10px", padding: "8px 14px", fontWeight: 800, cursor: "pointer" }}
              >
                ✕ Close
              </button>
            </div>

            <div style={{ padding: "22px 26px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px" }}>
              {(() => {
                const members = Array.isArray(liveSelected.members) && liveSelected.members.length > 0
                  ? liveSelected.members
                  : [{ name: liveSelected.leader_name, email: liveSelected.leader_email, phone: liveSelected.mobile, role: "Leader" as const }];
                const presentList = Array.isArray(liveSelected.present_members) ? liveSelected.present_members : [];

                return members.map((m, idx) => {
                  const isPresent = presentList.includes(m.name) || (Boolean(liveSelected.attendance_checked_in) && presentList.length === 0);
                  return (
                    <div
                      key={`${m.name}-${idx}`}
                      style={{
                        padding: "16px 18px",
                        borderRadius: "14px",
                        border: isPresent ? "1.5px solid #10b981" : "1.5px solid #e2e8f0",
                        background: isPresent ? "#ecfdf5" : "#f8fafc",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        flexWrap: "wrap",
                        gap: "12px",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "16.5px", color: "#0f172a" }}>{m.name}</strong>
                          <span style={{ fontSize: "10.5px", fontWeight: 800, padding: "2px 8px", borderRadius: "6px", background: "#ede9fe", color: "#6d28d9" }}>
                            {m.role || (idx === 0 ? "Leader" : "Member")}
                          </span>
                        </div>
                        <div style={{ fontSize: "13px", color: "#334155", marginTop: "4px" }}>
                          Email: <strong>{m.email || "N/A"}</strong>
                        </div>
                        <div style={{ fontSize: "13px", color: "#334155" }}>
                          Phone: <strong>{m.phone || liveSelected.mobile || "N/A"}</strong>
                        </div>
                        <div style={{ fontSize: "12.5px", color: "#64748b", marginTop: "2px" }}>
                          {liveSelected.college_name} • {liveSelected.department} ({liveSelected.year_of_study})
                        </div>
                      </div>

                      <span
                        style={{
                          padding: "5px 12px",
                          borderRadius: "999px",
                          fontSize: "12px",
                          fontWeight: 800,
                          background: isPresent ? "#dcfce7" : "#fee2e2",
                          color: isPresent ? "#15803d" : "#dc2626",
                        }}
                      >
                        {isPresent ? "✓ Entered" : "Not Entered"}
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
