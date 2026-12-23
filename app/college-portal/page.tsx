"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import * as XLSX from "xlsx";
import { UghamLoader } from "@/components/UghamLoader";
import MobileMenuDropdown from "@/components/MobileMenuDropdown";

interface CollegeUser {
  collegeName: string;
  username: string;
  contactEmail?: string;
}

interface TeamMember {
  name: string;
  email: string;
  role?: string;
  phone?: string;
}

interface CollegeRegistration {
  id: string;
  event_name: string;
  track?: string;
  domain: string;
  team_name: string;
  leader_name: string;
  leader_email: string;
  mobile: string;
  college_name: string;
  year_of_study: string;
  department: string;
  team_size: number;
  amount_paid: number;
  members: TeamMember[];
  created_at: string;
  round_status?: string;
  internship_selected?: boolean;
  internship_reason?: string;
  jury_feedback?: string;
}

export default function CollegePortalPage() {
  const router = useRouter();
  const [college, setCollege] = useState<CollegeUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState<CollegeRegistration[]>([]);
  const [studentProfiles, setStudentProfiles] = useState<Record<string, any>>({});
  const [activeTab, setActiveTab] = useState<"teams" | "rounds" | "internships" | "feedback" | "certificates">("teams");
  const [searchQuery, setSearchQuery] = useState("");
  const [inspectStudent, setInspectStudent] = useState<{ name: string; email: string; profile: any; certs: any[] } | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("ugham_college_user");
    if (!raw) {
      router.push("/college-login");
      return;
    }

    try {
      const parsed: CollegeUser = JSON.parse(raw);
      setCollege(parsed);

      fetch(`/api/college/portal?collegeName=${encodeURIComponent(parsed.collegeName)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.teams)) {
            setTeams(data.teams);
          }
          if (data.success && data.studentProfiles) {
            setStudentProfiles(data.studentProfiles);
          }
        })
        .catch((err) => console.error("Error loading college teams:", err))
        .finally(() => setLoading(false));
    } catch {
      router.push("/college-login");
    }
  }, [router]);

  const handleLogout = () => {
    fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    sessionStorage.removeItem("ugham_college_user");
    router.push("/college-login");
  };

  const getEventName = (raw: string) => {
    if (raw === "shepitch_chennai" || raw === "shepitch") return "ShePitch Chennai Edition 2";
    if (raw === "shepitch_coimbatore") return "ShePitch Coimbatore Edition";
    return "HackPick 2026";
  };

  const filteredTeams = teams.filter((t) => {
    const q = searchQuery.toLowerCase();
    return (
      t.team_name.toLowerCase().includes(q) ||
      t.leader_name.toLowerCase().includes(q) ||
      t.leader_email.toLowerCase().includes(q) ||
      t.domain.toLowerCase().includes(q) ||
      getEventName(t.event_name).toLowerCase().includes(q) ||
      (t.members && t.members.some((m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)))
    );
  });

  const totalStudents = teams.reduce((sum, t) => sum + (t.team_size || 0), 0);
  const totalInternships = teams.filter((t) => t.internship_selected).length;

  const handleExportExcel = () => {
    if (teams.length === 0) return;

    const rows = teams.map((t, idx) => ({
      "S.No": idx + 1,
      "Registration ID": t.id,
      "Competition": getEventName(t.event_name),
      "Track": t.track || "Sprint Arena",
      "Domain": t.domain,
      "Squad Name": t.team_name,
      "Team Size": t.team_size,
      "Leader Name": t.leader_name,
      "Leader Email": t.leader_email,
      "Department": t.department,
      "Year of Study": t.year_of_study,
      "Round Status": t.round_status || "Round 1: Screening",
      "Internship Selected": t.internship_selected ? "YES" : "NO",
      "Jury Feedback": t.jury_feedback || "Evaluation in progress",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "College Squads");
    XLSX.writeFile(wb, `${college?.collegeName || "College"}_Ugham_Squads.xlsx`);
  };

  if (loading) {
    return (
      <main style={{ minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <UghamLoader label="Loading College Dashboard..." />
      </main>
    );
  }

  if (!college) return null;

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f8fafc",
        padding: "130px 20px 80px",
        position: "relative",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: "1140px", margin: "0 auto" }}>
        {/* Header Console */}
        <div
          style={{
            background: "linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)",
            borderRadius: "24px",
            padding: "36px 32px",
            color: "#ffffff",
            marginBottom: "32px",
            boxShadow: "0 20px 40px rgba(15, 23, 42, 0.15)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "20px",
            }}
          >
            <div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "4px 12px",
                  borderRadius: "100px",
                  background: "rgba(16, 185, 129, 0.2)",
                  border: "1px solid rgba(16, 185, 129, 0.4)",
                  fontSize: "12px",
                  fontWeight: 800,
                  color: "#34d399",
                  marginBottom: "12px",
                }}
              >
                <span
                  style={{
                    width: "7px",
                    height: "7px",
                    borderRadius: "50%",
                    background: "#10b981",
                    boxShadow: "0 0 8px #10b981",
                  }}
                ></span>
                <span>ACCREDITED INSTITUTION CONSOLE</span>
              </div>

              <h1
                style={{
                  fontSize: "clamp(24px, 4vw, 32px)",
                  fontWeight: 900,
                  margin: "0 0 8px 0",
                  fontFamily: "'Outfit', sans-serif",
                }}
              >
                {college.collegeName}
              </h1>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", color: "#cbd5e1", fontSize: "13.5px" }}>
                <span>Username: <strong style={{ color: "#ffffff" }}>{college.username}</strong></span>
                <span>• Support: <strong style={{ color: "#a78bfa" }}>ughambusiness@gmail.com</strong></span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={teams.length === 0}
                style={{
                  padding: "11px 20px",
                  borderRadius: "12px",
                  background: "linear-gradient(135deg, #059669 0%, #10b981 100%)",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 800,
                  border: "none",
                  cursor: teams.length === 0 ? "not-allowed" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 6px 18px rgba(16, 185, 129, 0.3)",
                }}
              >
                <span>Download Report (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                style={{
                  padding: "11px 18px",
                  borderRadius: "12px",
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Log Out
              </button>
            </div>
          </div>

          {/* Quick KPI Strip */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "16px",
              marginTop: "28px",
              paddingTop: "24px",
              borderTop: "1px solid rgba(255, 255, 255, 0.12)",
            }}
          >
            <div>
              <div style={{ fontSize: "11.5px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase" }}>
                Enrolled Squads
              </div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#ffffff", marginTop: "4px" }}>
                {teams.length}
              </div>
            </div>

            <div>
              <div style={{ fontSize: "11.5px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase" }}>
                Active Students
              </div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#60a5fa", marginTop: "4px" }}>
                {totalStudents}
              </div>
            </div>

            <div>
              <div style={{ fontSize: "11.5px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase" }}>
                Internship Selected
              </div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#34d399", marginTop: "4px" }}>
                {totalInternships}
              </div>
            </div>

            <div>
              <div style={{ fontSize: "11.5px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase" }}>
                College Status
              </div>
              <div style={{ fontSize: "16px", fontWeight: 800, color: "#a78bfa", marginTop: "8px" }}>
                Active Partner Hub
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          <div style={{ width: "100%", flex: "1 1 100%" }}>
            <MobileMenuDropdown
              label="Institution Section"
              options={[
                { id: "teams", label: "All Squads & Students", badge: teams.length },
                { id: "rounds", label: "Rounds Progression" },
                { id: "internships", label: "Internship Selected", badge: totalInternships },
                { id: "feedback", label: "Jury Feedback" },
                { id: "certificates", label: "Student Certificates" },
              ]}
              value={activeTab}
              onChange={(v) => setActiveTab(v as any)}
            />
          </div>
          <div className="ugham-desktop-menu-tabs" style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setActiveTab("teams")}
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: activeTab === "teams" ? "#7C3AED" : "#ffffff",
                color: activeTab === "teams" ? "#ffffff" : "#475569",
                border: "1.5px solid",
                borderColor: activeTab === "teams" ? "#7C3AED" : "#e2e8f0",
                fontSize: "13px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              All Squads &amp; Students ({teams.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("rounds")}
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: activeTab === "rounds" ? "#7C3AED" : "#ffffff",
                color: activeTab === "rounds" ? "#ffffff" : "#475569",
                border: "1.5px solid",
                borderColor: activeTab === "rounds" ? "#7C3AED" : "#e2e8f0",
                fontSize: "13px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Rounds Progression
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("internships")}
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: activeTab === "internships" ? "#059669" : "#ffffff",
                color: activeTab === "internships" ? "#ffffff" : "#475569",
                border: "1.5px solid",
                borderColor: activeTab === "internships" ? "#059669" : "#e2e8f0",
                fontSize: "13px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              ★ Internship Selected ({totalInternships})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("feedback")}
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: activeTab === "feedback" ? "#d97706" : "#ffffff",
                color: activeTab === "feedback" ? "#ffffff" : "#475569",
                border: "1.5px solid",
                borderColor: activeTab === "feedback" ? "#d97706" : "#e2e8f0",
                fontSize: "13px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Jury Feedback
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("certificates")}
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: activeTab === "certificates" ? "#7C3AED" : "#ffffff",
                color: activeTab === "certificates" ? "#ffffff" : "#475569",
                border: "1.5px solid",
                borderColor: activeTab === "certificates" ? "#7C3AED" : "#e2e8f0",
                fontSize: "13px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Student Certificates
            </button>
          </div>

          <input
            type="text"
            placeholder="Search squad, leader, domain..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              padding: "10px 14px",
              borderRadius: "10px",
              border: "1.5px solid #cbd5e1",
              fontSize: "13px",
              outline: "none",
              minWidth: "240px",
              background: "#ffffff",
            }}
          />
        </div>

        {/* Content Section */}
        {activeTab === "certificates" ? (() => {
          const studentRosterMap = new Map<string, { name: string; email: string; certs: any[]; profile: any }>();
          teams.forEach((t: any) => {
            const roster = [
              { name: t.leader_name, email: t.leader_email },
              ...(t.members || []).map((m: any) => ({ name: m.name, email: m.email })),
            ];
            roster.forEach((person) => {
              const key = (person.email || "").trim().toLowerCase();
              if (!key) return;
              if (!studentRosterMap.has(key)) {
                studentRosterMap.set(key, {
                  name: person.name || key,
                  email: person.email,
                  certs: [],
                  profile: studentProfiles[key] || null,
                });
              }
              const entry = studentRosterMap.get(key)!;
              if (t.certificate_issued) {
                entry.certs.push({
                  id: `ev-${t.id}`,
                  title: t.certificate_title || `${getEventName(t.event_name)} — Official Certificate`,
                  issuer: "UGHAM Innovation",
                  issueDate: t.certificate_issued_at ? new Date(t.certificate_issued_at).toLocaleDateString("en-IN") : "",
                  credentialId: t.id,
                });
              }
            });
          });
          studentRosterMap.forEach((entry) => {
            const uploaded = Array.isArray(entry.profile?.certificates) ? entry.profile.certificates : [];
            entry.certs = [...entry.certs, ...uploaded];
          });
          const rosterList = Array.from(studentRosterMap.values()).filter((s) =>
            !searchQuery.trim() ||
            s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.certs.some((c) => (c.title || "").toLowerCase().includes(searchQuery.toLowerCase()))
          );

          return (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px" }}>
              {rosterList.length === 0 ? (
                <div style={{ gridColumn: "1 / -1", background: "#ffffff", borderRadius: "20px", border: "1.5px solid #e2e8f0", padding: "48px 24px", textAlign: "center", color: "#64748b" }}>
                  No students matched your search filter.
                </div>
              ) : (
                rosterList.map((st) => (
                  <div key={st.email} style={{ background: "#ffffff", borderRadius: "18px", border: "1.5px solid #e2e8f0", padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
                      <div>
                        <strong style={{ fontSize: "16px", color: "#0f172a" }}>{st.profile?.name || st.name}</strong>
                        <div style={{ fontSize: "12px", color: "#64748b" }}>{st.email}</div>
                      </div>
                      <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", background: "rgba(124, 58, 237, 0.1)", padding: "4px 9px", borderRadius: "999px" }}>
                        {st.certs.length} Certs
                      </span>
                    </div>

                    {/* Top Links for College Staff View */}
                    {(st.profile?.githubUrl || st.profile?.portfolioUrl || st.profile?.linkedinUrl || st.profile?.otherUrl) && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {st.profile?.githubUrl && (
                          <a href={st.profile.githubUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "11px", fontWeight: 700, padding: "4px 9px", borderRadius: "999px", background: "#f8fafc", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>
                            GitHub ↗
                          </a>
                        )}
                        {st.profile?.portfolioUrl && (
                          <a href={st.profile.portfolioUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "11px", fontWeight: 700, padding: "4px 9px", borderRadius: "999px", background: "#f8fafc", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>
                            Portfolio ↗
                          </a>
                        )}
                        {st.profile?.linkedinUrl && (
                          <a href={st.profile.linkedinUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "11px", fontWeight: 700, padding: "4px 9px", borderRadius: "999px", background: "#f8fafc", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>
                            LinkedIn ↗
                          </a>
                        )}
                        {st.profile?.otherUrl && (
                          <a href={st.profile.otherUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "11px", fontWeight: 700, padding: "4px 9px", borderRadius: "999px", background: "#f8fafc", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>
                            Other Link ↗
                          </a>
                        )}
                      </div>
                    )}

                    {st.certs.length === 0 ? (
                      <div style={{ padding: "12px", borderRadius: "10px", background: "#f8fafc", border: "1px dashed #cbd5e1", fontSize: "12px", color: "#64748b" }}>
                        No certificates logged yet.
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
                        {st.certs.map((c: any) => (
                          <div key={c.id} style={{ padding: "9px 11px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                            <strong style={{ fontSize: "12.5px", color: "#0f172a", display: "block" }}>{c.title}</strong>
                            <span style={{ fontSize: "11px", color: "#64748b" }}>
                              {c.issuer}{c.issueDate ? ` • ${c.issueDate}` : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setInspectStudent(st)}
                      style={{
                        marginTop: "auto",
                        padding: "8px 12px",
                        borderRadius: "9px",
                        border: "1px solid #cbd5e1",
                        background: "#ffffff",
                        color: "#7C3AED",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Inspect Full Student Profile &amp; Highlights →
                    </button>
                  </div>
                ))
              )}
            </div>
          );
        })() : filteredTeams.length === 0 ? (
          <div
            style={{
              background: "#ffffff",
              borderRadius: "20px",
              border: "1.5px solid #e2e8f0",
              padding: "48px 24px",
              textAlign: "center",
              color: "#64748b",
            }}
          >
            <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#0f172a", marginBottom: "8px" }}>
              No Squad Registrations Found
            </h3>
            <p style={{ fontSize: "13.5px", maxWidth: "450px", margin: "0 auto" }}>
              Students from {college.collegeName} will appear here as soon as they submit their squad entry through Events Hub.
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {filteredTeams.map((team, idx) => {
              const eventLabel = getEventName(team.event_name);
              const isShepitch = team.event_name.includes("shepitch");

              return (
                <div
                  key={team.id || idx}
                  style={{
                    background: "#ffffff",
                    borderRadius: "20px",
                    border: "1.5px solid #e2e8f0",
                    padding: "26px 28px",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.02)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "14px",
                      borderBottom: "1px solid #f1f5f9",
                      paddingBottom: "16px",
                      marginBottom: "16px",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                        <h3 style={{ fontSize: "18px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
                          {team.team_name}
                        </h3>
                        <span
                          style={{
                            background: isShepitch ? "#fdf2f8" : "#eff6ff",
                            color: isShepitch ? "#C026D3" : "#2563EB",
                            padding: "3px 10px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 800,
                          }}
                        >
                          {eventLabel}
                        </span>
                        <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 700 }}>
                          • {team.domain} {team.track ? `(${team.track})` : ""}
                        </span>
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#64748b", marginTop: "4px" }}>
                        Dept: <strong style={{ color: "#334155" }}>{team.department}</strong> | Year: {team.year_of_study}
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      {team.internship_selected && (
                        <span
                          style={{
                            background: "rgba(16, 185, 129, 0.15)",
                            color: "#059669",
                            border: "1px solid rgba(16, 185, 129, 0.3)",
                            padding: "4px 12px",
                            borderRadius: "100px",
                            fontSize: "11.5px",
                            fontWeight: 900,
                          }}
                        >
                          ★ Internship Selected
                        </span>
                      )}

                      <span
                        style={{
                          background: "rgba(124, 58, 237, 0.1)",
                          color: "#7C3AED",
                          padding: "4px 12px",
                          borderRadius: "100px",
                          fontSize: "12px",
                          fontWeight: 800,
                        }}
                      >
                        {team.round_status || "Round 1: Screening"}
                      </span>
                    </div>
                  </div>

                  {/* Student Members Breakdown */}
                  <div>
                    <h5
                      style={{
                        fontSize: "12px",
                        fontWeight: 800,
                        color: "#64748b",
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        margin: "0 0 10px 0",
                      }}
                    >
                      Enrolled Squad Students ({team.team_size} Members)
                    </h5>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                        gap: "12px",
                      }}
                    >
                      {/* Leader */}
                      {(() => {
                        const lp = studentProfiles[(team.leader_email || "").trim().toLowerCase()];
                        const lCerts = Array.isArray(lp?.certificates) ? lp.certificates : [];
                        return (
                          <div
                            style={{
                              background: "#f8fafc",
                              borderRadius: "12px",
                              padding: "12px 14px",
                              border: "1px solid #e2e8f0",
                              display: "flex",
                              flexDirection: "column",
                              gap: "6px",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "2px" }}>
                              <strong style={{ fontSize: "13.5px", color: "#0f172a" }}>{team.leader_name}</strong>
                              <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#7C3AED", background: "rgba(124, 58, 237, 0.1)", padding: "2px 6px", borderRadius: "4px" }}>
                                Leader
                              </span>
                            </div>
                            <div style={{ fontSize: "12px", color: "#64748b" }}>{team.leader_email}</div>
                            <div style={{ fontSize: "11px", color: "#94a3b8" }}>Ph: {team.mobile}</div>
                            {(lp?.githubUrl || lp?.portfolioUrl || lp?.linkedinUrl || lp?.otherUrl) && (
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "2px" }}>
                                {lp?.githubUrl && <a href={lp.githubUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "10.5px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>GitHub ↗</a>}
                                {lp?.portfolioUrl && <a href={lp.portfolioUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "10.5px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>Portfolio ↗</a>}
                                {lp?.linkedinUrl && <a href={lp.linkedinUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "10.5px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>LinkedIn ↗</a>}
                                {lp?.otherUrl && <a href={lp.otherUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "10.5px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>Link ↗</a>}
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setInspectStudent({
                                  name: lp?.name || team.leader_name,
                                  email: team.leader_email,
                                  profile: lp || null,
                                  certs: [
                                    ...((team as any).certificate_issued
                                      ? [{ id: `ev-${team.id}`, title: (team as any).certificate_title || `${eventLabel} Certificate`, issuer: "UGHAM", issueDate: "" }]
                                      : []),
                                    ...lCerts,
                                  ],
                                })
                              }
                              style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, color: "#7C3AED", fontSize: "11.5px", fontWeight: 800, cursor: "pointer", marginTop: "2px" }}
                            >
                              Certificates ({lCerts.length + ((team as any).certificate_issued ? 1 : 0)}) &amp; Profile →
                            </button>
                          </div>
                        );
                      })()}

                      {/* Additional Members */}
                      {team.members &&
                        team.members.map((m, mIdx) => {
                          const mp = studentProfiles[(m.email || "").trim().toLowerCase()];
                          const mCerts = Array.isArray(mp?.certificates) ? mp.certificates : [];
                          return (
                            <div
                              key={mIdx}
                              style={{
                                background: "#f8fafc",
                                borderRadius: "12px",
                                padding: "12px 14px",
                                border: "1px solid #e2e8f0",
                                display: "flex",
                                flexDirection: "column",
                                gap: "6px",
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "2px" }}>
                                <strong style={{ fontSize: "13.5px", color: "#0f172a" }}>{m.name}</strong>
                                <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }}>
                                  Member
                                </span>
                              </div>
                              <div style={{ fontSize: "12px", color: "#64748b" }}>{m.email}</div>
                              {(mp?.githubUrl || mp?.portfolioUrl || mp?.linkedinUrl || mp?.otherUrl) && (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "2px" }}>
                                  {mp?.githubUrl && <a href={mp.githubUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "10.5px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>GitHub ↗</a>}
                                  {mp?.portfolioUrl && <a href={mp.portfolioUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "10.5px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>Portfolio ↗</a>}
                                  {mp?.linkedinUrl && <a href={mp.linkedinUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "10.5px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>LinkedIn ↗</a>}
                                  {mp?.otherUrl && <a href={mp.otherUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "10.5px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#0f172a", textDecoration: "none" }}>Link ↗</a>}
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setInspectStudent({
                                    name: mp?.name || m.name,
                                    email: m.email,
                                    profile: mp || null,
                                    certs: [
                                      ...((team as any).certificate_issued
                                        ? [{ id: `ev-${team.id}-${mIdx}`, title: (team as any).certificate_title || `${eventLabel} Certificate`, issuer: "UGHAM", issueDate: "" }]
                                        : []),
                                      ...mCerts,
                                    ],
                                  })
                                }
                                style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, color: "#7C3AED", fontSize: "11.5px", fontWeight: 800, cursor: "pointer", marginTop: "2px" }}
                              >
                                Certificates ({mCerts.length + ((team as any).certificate_issued ? 1 : 0)}) &amp; Profile →
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Jury Feedback & Internship Purpose Box if Available */}
                  {(team.jury_feedback || team.internship_reason) && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px", marginTop: "16px" }}>
                      {team.jury_feedback && (
                        <div
                          style={{
                            padding: "14px 16px",
                            borderRadius: "12px",
                            background: "rgba(245, 158, 11, 0.08)",
                            border: "1px solid rgba(245, 158, 11, 0.25)",
                          }}
                        >
                          <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#b45309", textTransform: "uppercase", marginBottom: "4px" }}>
                            Official Jury Evaluation Feedback:
                          </div>
                          <div style={{ fontSize: "13px", color: "#78350f", lineHeight: "1.5" }}>
                            {team.jury_feedback}
                          </div>
                        </div>
                      )}
                      {team.internship_reason && (
                        <div
                          style={{
                            padding: "14px 16px",
                            borderRadius: "12px",
                            background: "#f8fafc",
                            border: "1px solid #cbd5e1",
                          }}
                        >
                          <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#334155", textTransform: "uppercase", marginBottom: "4px" }}>
                            Internship Selection Purpose / Notes:
                          </div>
                          <div style={{ fontSize: "13px", color: "#0f172a", lineHeight: "1.5" }}>
                            {team.internship_reason}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── COLLEGE STUDENT CERTIFICATES & PROFILE INSPECTOR MODAL ── */}
      {inspectStudent && (
        <div className="section-picker-backdrop" onClick={() => setInspectStudent(null)}>
          <div
            className="modal-animate-in"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "560px",
              maxHeight: "88vh",
              overflowY: "auto",
              background: "#ffffff",
              borderRadius: "24px",
              border: "1.5px solid #e2e8f0",
              padding: "26px",
              boxShadow: "0 28px 65px rgba(15, 23, 42, 0.35)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
              <div>
                <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase" }}>STUDENT CREDENTIAL PROFILE</span>
                <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "21px", fontWeight: 900, margin: "2px 0 2px", color: "#0f172a" }}>{inspectStudent.name}</h3>
                <div style={{ fontSize: "12.5px", color: "#64748b" }}>{inspectStudent.email}</div>
              </div>
              <button type="button" onClick={() => setInspectStudent(null)} className="admin-studio-btn sm">✕</button>
            </div>

            {/* External Profile Links at Top */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {inspectStudent.profile?.githubUrl && (
                <a href={inspectStudent.profile.githubUrl} target="_blank" rel="noopener noreferrer" style={{ padding: "6px 12px", borderRadius: "999px", background: "#f8fafc", border: "1.5px solid #cbd5e1", color: "#0f172a", fontSize: "12px", fontWeight: 700, textDecoration: "none" }}>
                  GitHub ↗
                </a>
              )}
              {inspectStudent.profile?.portfolioUrl && (
                <a href={inspectStudent.profile.portfolioUrl} target="_blank" rel="noopener noreferrer" style={{ padding: "6px 12px", borderRadius: "999px", background: "#f8fafc", border: "1.5px solid #cbd5e1", color: "#0f172a", fontSize: "12px", fontWeight: 700, textDecoration: "none" }}>
                  Portfolio ↗
                </a>
              )}
              {inspectStudent.profile?.linkedinUrl && (
                <a href={inspectStudent.profile.linkedinUrl} target="_blank" rel="noopener noreferrer" style={{ padding: "6px 12px", borderRadius: "999px", background: "#f8fafc", border: "1.5px solid #cbd5e1", color: "#0f172a", fontSize: "12px", fontWeight: 700, textDecoration: "none" }}>
                  LinkedIn ↗
                </a>
              )}
              {inspectStudent.profile?.otherUrl && (
                <a href={inspectStudent.profile.otherUrl} target="_blank" rel="noopener noreferrer" style={{ padding: "6px 12px", borderRadius: "999px", background: "#f8fafc", border: "1.5px solid #cbd5e1", color: "#0f172a", fontSize: "12px", fontWeight: 700, textDecoration: "none" }}>
                  Other Link ↗
                </a>
              )}
            </div>

            {/* Certificates List */}
            <div>
              <h4 style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", textTransform: "uppercase", margin: "0 0 8px" }}>
                Certificates ({inspectStudent.certs.length})
              </h4>
              {inspectStudent.certs.length === 0 ? (
                <div style={{ padding: "14px", borderRadius: "12px", background: "#f8fafc", border: "1px dashed #cbd5e1", fontSize: "12.5px", color: "#64748b" }}>
                  No certificates recorded for this student yet.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {inspectStudent.certs.map((c: any) => (
                    <div key={c.id} style={{ padding: "11px 13px", borderRadius: "12px", background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <div>
                        <strong style={{ fontSize: "13.5px", color: "#0f172a", display: "block" }}>{c.title}</strong>
                        <span style={{ fontSize: "12px", color: "#64748b" }}>
                          {c.issuer}{c.issueDate ? ` • ${c.issueDate}` : ""}{c.credentialId ? ` • ${c.credentialId}` : ""}
                        </span>
                      </div>
                      {c.credentialUrl && (
                        <a href={c.credentialUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", fontWeight: 800, color: "#7C3AED", textDecoration: "none" }}>
                          Verify ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* LinkedIn-Style Highlights if Present */}
            {Array.isArray(inspectStudent.profile?.highlights) && inspectStudent.profile.highlights.length > 0 && (
              <div>
                <h4 style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", textTransform: "uppercase", margin: "0 0 8px" }}>
                  Student Highlights ({inspectStudent.profile.highlights.length})
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {inspectStudent.profile.highlights.map((hl: any) => (
                    <div key={hl.id} style={{ padding: "11px 13px", borderRadius: "12px", background: "#faf5ff", border: "1px solid #e9d5ff" }}>
                      <strong style={{ fontSize: "13.5px", color: "#0f172a", display: "block" }}>{hl.title}</strong>
                      <span style={{ fontSize: "12px", color: "#6D28D9" }}>{hl.subtitle}</span>
                      {hl.description && <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#475569" }}>{hl.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
