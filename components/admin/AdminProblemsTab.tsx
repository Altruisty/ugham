"use client";

import { useEffect, useState } from "react";
import type { EventEditionRecord } from "@/lib/editions";

interface AdminProblemsTabProps {
  edition: EventEditionRecord | null;
  accentHex: string;
  accentGrad: string;
  onRefreshAll: () => Promise<void>;
}

export default function AdminProblemsTab({
  edition,
  accentHex,
  accentGrad,
  onRefreshAll,
}: AdminProblemsTabProps) {
  const [domains, setDomains] = useState<string[]>([]);
  const [psMap, setPsMap] = useState<Record<string, string[]>>({});
  const [activeDomain, setActiveDomain] = useState<string>("");

  const [newDomain, setNewDomain] = useState("");
  const [editingDomain, setEditingDomain] = useState<string | null>(null);
  const [editingDomainVal, setEditingDomainVal] = useState("");

  const [newProblem, setNewProblem] = useState("");
  const [editingPsIdx, setEditingPsIdx] = useState<number | null>(null);
  const [editingPsVal, setEditingPsVal] = useState("");

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const dList = Array.isArray(edition?.domains) ? edition!.domains : [];
    const map = edition?.metadata?.problemStatementsByDomain || {};
    setDomains(dList);
    setPsMap(map);
    setActiveDomain((prev) => (prev && dList.includes(prev) ? prev : dList[0] || ""));
  }, [edition]);

  const persist = async (nextDomains: string[], nextMap: Record<string, string[]>, notice: string) => {
    if (!edition) return;
    setSaving(true);
    setMsg("");
    try {
      const updated: EventEditionRecord = {
        ...edition,
        domains: nextDomains,
        metadata: {
          ...(edition.metadata || {}),
          problemStatementsByDomain: nextMap,
        },
      };
      const res = await fetch("/api/events/editions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setDomains(nextDomains);
        setPsMap(nextMap);
        setMsg(notice);
        await onRefreshAll();
      } else {
        alert("Failed saving changes.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newDomain.trim().toUpperCase();
    if (!clean || domains.includes(clean)) return;
    const nextDomains = [...domains, clean];
    const nextMap = { ...psMap, [clean]: psMap[clean] || [] };
    setNewDomain("");
    setActiveDomain(clean);
    await persist(nextDomains, nextMap, `Added domain "${clean}".`);
  };

  const handleRenameDomain = async (oldName: string) => {
    const clean = editingDomainVal.trim().toUpperCase();
    if (!clean || (clean !== oldName && domains.includes(clean))) {
      setEditingDomain(null);
      return;
    }
    const nextDomains = domains.map((d) => (d === oldName ? clean : d));
    const nextMap = { ...psMap };
    nextMap[clean] = nextMap[oldName] || [];
    if (clean !== oldName) delete nextMap[oldName];
    setEditingDomain(null);
    if (activeDomain === oldName) setActiveDomain(clean);
    await persist(nextDomains, nextMap, `Renamed domain to "${clean}".`);
  };

  const handleDeleteDomain = async (name: string) => {
    if (!confirm(`Delete domain "${name}" and its problem statements?`)) return;
    const nextDomains = domains.filter((d) => d !== name);
    const nextMap = { ...psMap };
    delete nextMap[name];
    if (activeDomain === name) setActiveDomain(nextDomains[0] || "");
    await persist(nextDomains, nextMap, `Deleted domain "${name}".`);
  };

  const handleAddProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDomain || !newProblem.trim()) return;
    const nextList = [...(psMap[activeDomain] || []), newProblem.trim()];
    const nextMap = { ...psMap, [activeDomain]: nextList };
    setNewProblem("");
    await persist(domains, nextMap, `Added problem statement to "${activeDomain}".`);
  };

  const handleSaveEditPs = async (idx: number) => {
    if (!activeDomain || !editingPsVal.trim()) {
      setEditingPsIdx(null);
      return;
    }
    const nextList = [...(psMap[activeDomain] || [])];
    nextList[idx] = editingPsVal.trim();
    const nextMap = { ...psMap, [activeDomain]: nextList };
    setEditingPsIdx(null);
    await persist(domains, nextMap, `Updated problem statement in "${activeDomain}".`);
  };

  const handleDeletePs = async (idx: number) => {
    if (!activeDomain) return;
    const nextList = (psMap[activeDomain] || []).filter((_, i) => i !== idx);
    const nextMap = { ...psMap, [activeDomain]: nextList };
    await persist(domains, nextMap, `Deleted problem statement from "${activeDomain}".`);
  };

  if (!edition) {
    return <div style={{ padding: "32px", background: "#fff", borderRadius: "18px", border: "1px solid #e2e8f0" }}>No edition found for this event.</div>;
  }

  const currentProblems = psMap[activeDomain] || [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {msg && (
        <div style={{ padding: "12px 16px", borderRadius: "12px", background: "#f0fdf4", border: "1px solid #86efac", color: "#15803d", fontSize: "13px", fontWeight: 700 }}>
          ✓ {msg}
        </div>
      )}

      {/* Domains Manager */}
      <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "16px" }}>
        <div>
          <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
            Domains Manager ({domains.length})
          </h3>
          <p style={{ margin: "3px 0 0", fontSize: "13px", color: "#64748b" }}>
            Add, rename, or remove competition domains. Click any domain to manage its problem statements below.
          </p>
        </div>

        <form onSubmit={handleAddDomain} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <input
            type="text"
            className="admin-studio-input"
            placeholder="New Domain Name (e.g. AI & ML, FINTECH)..."
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            style={{ flex: "1 1 240px" }}
          />
          <button
            type="submit"
            disabled={saving}
            style={{ padding: "0 20px", height: "46px", borderRadius: "11px", border: "none", background: accentGrad, color: "#ffffff", fontSize: "13.5px", fontWeight: 800, cursor: "pointer" }}
          >
            + Add Domain
          </button>
        </form>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {domains.map((dom) => {
            const isSel = activeDomain === dom;
            const isEd = editingDomain === dom;
            return (
              <div
                key={dom}
                style={{
                  padding: "12px 16px",
                  borderRadius: "12px",
                  border: isSel ? `2px solid ${accentHex}` : "1.5px solid #e2e8f0",
                  background: isSel ? "#f8fafc" : "#ffffff",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                {isEd ? (
                  <div style={{ display: "flex", gap: "8px", flex: "1 1 220px" }}>
                    <input type="text" className="admin-studio-input" value={editingDomainVal} onChange={(e) => setEditingDomainVal(e.target.value)} />
                    <button type="button" className="admin-studio-btn sm" style={{ background: accentGrad, color: "#fff", borderColor: "transparent" }} onClick={() => handleRenameDomain(dom)}>
                      Save
                    </button>
                    <button type="button" className="admin-studio-btn sm" onClick={() => setEditingDomain(null)}>Cancel</button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveDomain(dom)}
                    style={{ background: "none", border: "none", padding: 0, cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: "10px" }}
                  >
                    <strong style={{ fontSize: "15px", color: isSel ? accentHex : "#0f172a" }}>{dom}</strong>
                    <span style={{ fontSize: "11px", fontWeight: 800, padding: "2px 8px", borderRadius: "999px", background: "#f1f5f9", color: "#475569" }}>
                      {(psMap[dom] || []).length} statements
                    </span>
                  </button>
                )}

                {!isEd && (
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button type="button" className="admin-studio-btn sm" onClick={() => { setEditingDomain(dom); setEditingDomainVal(dom); }}>
                      Edit
                    </button>
                    <button type="button" className="admin-studio-btn sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDeleteDomain(dom)}>
                      Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Problem Statements Manager */}
      <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "16px" }}>
        <div>
          <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
            Problem Statements {activeDomain ? `— ${activeDomain}` : ""}
          </h3>
          <p style={{ margin: "3px 0 0", fontSize: "13px", color: "#64748b" }}>
            Students select from these statements inside Round 1 submission forms.
          </p>
        </div>

        {!activeDomain ? (
          <div style={{ padding: "24px", borderRadius: "12px", background: "#f8fafc", color: "#64748b", textAlign: "center" }}>
            Select or add a domain above to manage its problem statements.
          </div>
        ) : (
          <>
            <form onSubmit={handleAddProblem} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <input
                type="text"
                className="admin-studio-input"
                placeholder={`Add problem statement under ${activeDomain}...`}
                value={newProblem}
                onChange={(e) => setNewProblem(e.target.value)}
                style={{ flex: "1 1 280px" }}
              />
              <button
                type="submit"
                disabled={saving}
                style={{ padding: "0 20px", height: "46px", borderRadius: "11px", border: "none", background: accentGrad, color: "#ffffff", fontSize: "13.5px", fontWeight: 800, cursor: "pointer" }}
              >
                + Add Statement
              </button>
            </form>

            {currentProblems.length === 0 ? (
              <div style={{ padding: "24px", borderRadius: "12px", background: "#f8fafc", border: "1.5px dashed #cbd5e1", color: "#64748b", textAlign: "center" }}>
                No problem statements added for {activeDomain} yet.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {currentProblems.map((ps, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "14px 16px",
                      borderRadius: "12px",
                      background: "#f8fafc",
                      border: "1.5px solid #e2e8f0",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    {editingPsIdx === idx ? (
                      <div style={{ display: "flex", gap: "8px", flex: "1 1 260px", flexWrap: "wrap" }}>
                        <input type="text" className="admin-studio-input" value={editingPsVal} onChange={(e) => setEditingPsVal(e.target.value)} style={{ flex: 1 }} />
                        <button type="button" className="admin-studio-btn sm" style={{ background: accentGrad, color: "#fff", borderColor: "transparent" }} onClick={() => handleSaveEditPs(idx)}>
                          Save
                        </button>
                        <button type="button" className="admin-studio-btn sm" onClick={() => setEditingPsIdx(null)}>Cancel</button>
                      </div>
                    ) : (
                      <>
                        <div style={{ fontSize: "14px", fontWeight: 600, color: "#0f172a", flex: "1 1 240px" }}>
                          <span style={{ fontWeight: 800, color: accentHex, marginRight: "8px" }}>{idx + 1}.</span>
                          {ps}
                        </div>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button type="button" className="admin-studio-btn sm" onClick={() => { setEditingPsIdx(idx); setEditingPsVal(ps); }}>
                            Edit
                          </button>
                          <button type="button" className="admin-studio-btn sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDeletePs(idx)}>
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
