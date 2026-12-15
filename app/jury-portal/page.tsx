"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CustomSelect from "@/components/CustomSelect";
import { UghamLoader } from "@/components/UghamLoader";

const ROUND_OPTIONS = [
  { value: "Round 1 (PPT & Video Submission)", label: "Round 1: PPT & Video Submission" },
  { value: "Round 2 (Prototype & Video Explanation)", label: "Round 2: Prototype & Video" },
  { value: "Round 3 (Present to Juries)", label: "Round 3: Present to Juries" },
  { value: "Winner / Grand Champion", label: "Winner / Grand Champion" },
  { value: "Eliminated in Round 1", label: "Evaluation Concluded (Round 1)" },
  { value: "Eliminated in Round 2", label: "Evaluation Concluded (Round 2)" },
];

export default function JuryPortalPage() {
  const router = useRouter();
  const [jury, setJury] = useState<any>(null);
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState("");

  useEffect(() => {
    const raw = sessionStorage.getItem("ugham_jury_session");
    if (!raw) {
      router.push("/jury-login");
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      fetch("/api/jury/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: parsed.username, password: parsed.password }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (!data.success) {
            sessionStorage.removeItem("ugham_jury_session");
            router.push("/jury-login");
            return;
          }
          setJury(data.jury);
          setTeams(data.teams || []);
        })
        .catch(() => router.push("/jury-login"))
        .finally(() => setLoading(false));
    } catch {
      router.push("/jury-login");
    }
  }, [router]);

  const handleUpdateEvaluation = async (teamId: string, updates: Record<string, any>) => {
    setSavingId(teamId);
    try {
      const res = await fetch("/api/admin/registrations/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: teamId, ...updates }),
      });
      const data = await res.json();
      if (data.success) {
        setTeams((prev) => prev.map((t) => (t.id === teamId ? { ...t, ...updates } : t)));
        setSavedBanner("Evaluation saved and synced live.");
        setTimeout(() => setSavedBanner(""), 2500);
      }
    } catch {
      // handled
    } finally {
      setSavingId(null);
    }
  };

  if (loading || !jury) {
    return (
      <main style={{ minHeight: "85vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <UghamLoader label="Loading Jury Evaluation Portal..." />
      </main>
    );
  }

  const filtered = teams.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (t.team_name || "").toLowerCase().includes(q) ||
      (t.college_name || "").toLowerCase().includes(q) ||
      (t.domain || "").toLowerCase().includes(q) ||
      (t.id || "").toLowerCase().includes(q)
    );
  });

  return (
    <main style={{ minHeight: "100vh", background: "#f8fafc", padding: "130px 20px 80px" }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "22px" }}>
        <div
          style={{
            background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 70%, #3b0764 100%)",
            borderRadius: "24px",
            padding: "28px 30px",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <span style={{ fontSize: "11px", fontWeight: 800, color: "#c4b5fd", letterSpacing: "0.7px", textTransform: "uppercase" }}>
              JURY EVALUATION PORTAL • {jury.eventSlug.replace(/_/g, " ").toUpperCase()}
            </span>
            <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "28px", fontWeight: 900, margin: "6px 0 4px" }}>
              Welcome, {jury.name}
            </h1>
            <p style={{ margin: 0, fontSize: "13.5px", color: "#cbd5e1" }}>
              {jury.specialization} • Assigned Squads: <strong>{teams.length}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sessionStorage.removeItem("ugham_jury_session");
              router.push("/jury-login");
            }}
            style={{
              padding: "10px 18px",
              borderRadius: "10px",
              background: "rgba(255,255,255,0.14)",
              border: "1px solid rgba(255,255,255,0.24)",
              color: "#ffffff",
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            Log Out
          </button>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <input
            type="text"
            className="admin-studio-input"
            placeholder="Search team name, college, domain, or squad ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: "360px" }}
          />
          {savedBanner && (
            <span style={{ padding: "8px 14px", borderRadius: "10px", background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#059669", fontSize: "13px", fontWeight: 700 }}>
              ✓ {savedBanner}
            </span>
          )}
        </div>

        {filtered.length === 0 ? (
          <div style={{ background: "#ffffff", borderRadius: "20px", border: "1.5px solid #e2e8f0", padding: "48px 24px", textAlign: "center", color: "#64748b" }}>
            No participating teams found for your assigned event yet.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {filtered.map((team) => {
              const subs = team.round_submissions || {};
              return (
                <div
                  key={team.id}
                  style={{
                    background: "#ffffff",
                    borderRadius: "20px",
                    border: "1.5px solid #e2e8f0",
                    padding: "22px 24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "19px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                        {team.team_name} <span style={{ fontSize: "12.5px", color: "#64748b", fontWeight: 600 }}>({team.id})</span>
                      </h3>
                      <div style={{ fontSize: "13px", color: "#475569", marginTop: "4px" }}>
                        {team.college_name} • Domain: <strong>{team.domain}</strong>
                        {team.track ? ` • ${team.track}` : ""}
                      </div>
                    </div>
                    <span style={{ fontSize: "12px", fontWeight: 800, padding: "4px 10px", borderRadius: "999px", background: "rgba(124, 58, 237, 0.1)", color: "#7C3AED" }}>
                      {team.round_status || "Round 1"}
                    </span>
                  </div>

                  {/* Links submitted by team */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                    {subs.round1?.pptLink && (
                      <a href={subs.round1.pptLink} target="_blank" rel="noopener noreferrer" style={{ padding: "6px 12px", borderRadius: "8px", background: "#f8fafc", border: "1px solid #cbd5e1", color: "#2563EB", fontSize: "12.5px", fontWeight: 700, textDecoration: "none" }}>
                        Round 1 PPT ↗
                      </a>
                    )}
                    {subs.round1?.videoLink && (
                      <a href={subs.round1.videoLink} target="_blank" rel="noopener noreferrer" style={{ padding: "6px 12px", borderRadius: "8px", background: "#f8fafc", border: "1px solid #cbd5e1", color: "#2563EB", fontSize: "12.5px", fontWeight: 700, textDecoration: "none" }}>
                        Round 1 Video ↗
                      </a>
                    )}
                    {subs.round2?.prototypeLink && (
                      <a href={subs.round2.prototypeLink} target="_blank" rel="noopener noreferrer" style={{ padding: "6px 12px", borderRadius: "8px", background: "#f8fafc", border: "1px solid #cbd5e1", color: "#7C3AED", fontSize: "12.5px", fontWeight: 700, textDecoration: "none" }}>
                        Round 2 Prototype ↗
                      </a>
                    )}
                    {subs.round2?.videoLink && (
                      <a href={subs.round2.videoLink} target="_blank" rel="noopener noreferrer" style={{ padding: "6px 12px", borderRadius: "8px", background: "#f8fafc", border: "1px solid #cbd5e1", color: "#7C3AED", fontSize: "12.5px", fontWeight: 700, textDecoration: "none" }}>
                        Round 2 Demo Video ↗
                      </a>
                    )}
                    {subs.round3?.deckLink && (
                      <a href={subs.round3.deckLink} target="_blank" rel="noopener noreferrer" style={{ padding: "6px 12px", borderRadius: "8px", background: "#f8fafc", border: "1px solid #cbd5e1", color: "#059669", fontSize: "12.5px", fontWeight: 700, textDecoration: "none" }}>
                        Round 3 Deck ↗
                      </a>
                    )}
                  </div>

                  <div className="admin-studio-grid-2">
                    <div>
                      <label className="admin-studio-label">Round Status Decision</label>
                      <CustomSelect
                        compact
                        options={ROUND_OPTIONS}
                        value={team.round_status || "Round 1 (PPT & Video Submission)"}
                        onChange={(val) => handleUpdateEvaluation(team.id, { round_status: val })}
                        disabled={savingId === team.id}
                      />
                    </div>
                    <div>
                      <label className="admin-studio-label">Jury Feedback / Remarks</label>
                      <input
                        type="text"
                        className="admin-studio-input"
                        defaultValue={team.jury_feedback || ""}
                        placeholder="Enter constructive evaluation feedback..."
                        onBlur={(e) => {
                          const val = e.target.value.trim();
                          if (val !== (team.jury_feedback || "")) {
                            void handleUpdateEvaluation(team.id, { jury_feedback: val });
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
