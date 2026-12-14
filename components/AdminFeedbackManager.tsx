"use client";

import { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import type { StudentFeedbackRecord, FollowUpStatus } from "@/lib/feedback";

const LOGO_GRADIENT = "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)";

const STATUS_OPTIONS: FollowUpStatus[] = ["Not Contacted", "Contacted", "Resolved"];

export default function AdminFeedbackManager() {
  const [feedbackList, setFeedbackList] = useState<StudentFeedbackRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | FollowUpStatus>("ALL");
  const [selectedItem, setSelectedItem] = useState<StudentFeedbackRecord | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [adminNotesDraft, setAdminNotesDraft] = useState("");

  const fetchFeedback = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/feedback");
      const data = await res.json();
      if (data.success && Array.isArray(data.feedback)) {
        setFeedbackList(data.feedback);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  const handleUpdateStatus = async (id: string, followUpStatus: FollowUpStatus, notes?: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          followUpStatus,
          ...(notes !== undefined ? { adminNotes: notes } : {}),
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.feedback)) {
        setFeedbackList(data.feedback);
        if (selectedItem?.id === id) {
          const updated = data.feedback.find((f: StudentFeedbackRecord) => f.id === id);
          if (updated) setSelectedItem(updated);
        }
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDownloadReport = () => {
    const rows = feedbackList.map((f) => ({
      "Feedback ID": f.id,
      "Student Name": f.userName,
      "Email ID": f.userEmail,
      "Contact Number": f.phone || "-",
      "College Name": f.collegeName || "-",
      "Activity Type": f.activityType || "Event",
      "Event / Programme": f.eventName,
      "Follow-Up Status": f.followUpStatus || "Not Contacted",
      "Q1 Initiative Opinion": f.answers?.q1_opinion || "-",
      "Q1 Reason": f.answers?.q1_reason || "-",
      "Q2 Future Events": (f.answers?.q2_futureEvents || []).join(", ") + (f.answers?.q2_other ? ` (${f.answers.q2_other})` : ""),
      "Q3 Explore Interests": f.answers?.q3_exploreOpportunities || "-",
      "Q3 Reason": f.answers?.q3_reason || "-",
      "Q4 Recommend": f.answers?.q4_recommend || "-",
      "Q4 Reason": f.answers?.q4_reason || "-",
      "Q5 Skill Development": f.answers?.q5_skillDevelopment || "-",
      "Q5 Additional Skills": f.answers?.q5_reason || "-",
      "Q6 Expectations": f.answers?.q6_expectations || "-",
      "Q7 App Features": f.answers?.q7_appFeatures || "-",
      "Q8 Ideas / Suggestions": f.answers?.q8_ideas || "-",
      "Admin Notes": f.adminNotes || "",
      "Submitted Date": new Date(f.createdAt).toLocaleString("en-IN"),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Student_Feedback");
    XLSX.writeFile(wb, `UGHAM_Feedback_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = feedbackList.filter((item) => {
    const statusMatch = statusFilter === "ALL" || (item.followUpStatus || "Not Contacted") === statusFilter;
    if (!statusMatch) return false;
    if (!q) return true;
    return (
      item.userName.toLowerCase().includes(q) ||
      item.userEmail.toLowerCase().includes(q) ||
      (item.phone || "").toLowerCase().includes(q) ||
      (item.collegeName || "").toLowerCase().includes(q) ||
      (item.eventName || "").toLowerCase().includes(q)
    );
  });

  const countByStatus = (s: FollowUpStatus) =>
    feedbackList.filter((f) => (f.followUpStatus || "Not Contacted") === s).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Top KPI Summary */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "14px" }}>
        <div style={{ padding: "18px", borderRadius: "18px", background: "#ffffff", border: "1.5px solid #e2e8f0" }}>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>Total Responses</span>
          <div style={{ fontSize: "26px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>{feedbackList.length}</div>
        </div>
        <div style={{ padding: "18px", borderRadius: "18px", background: "#fffbeb", border: "1.5px solid #fde68a" }}>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#b45309", textTransform: "uppercase" }}>Not Contacted</span>
          <div style={{ fontSize: "26px", fontWeight: 900, color: "#b45309", marginTop: "4px" }}>{countByStatus("Not Contacted")}</div>
        </div>
        <div style={{ padding: "18px", borderRadius: "18px", background: "#eff6ff", border: "1.5px solid #bfdbfe" }}>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#1d4ed8", textTransform: "uppercase" }}>Contacted</span>
          <div style={{ fontSize: "26px", fontWeight: 900, color: "#1d4ed8", marginTop: "4px" }}>{countByStatus("Contacted")}</div>
        </div>
        <div style={{ padding: "18px", borderRadius: "18px", background: "#ecfdf5", border: "1.5px solid #a7f3d0" }}>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#047857", textTransform: "uppercase" }}>Resolved</span>
          <div style={{ fontSize: "26px", fontWeight: 900, color: "#059669", marginTop: "4px" }}>{countByStatus("Resolved")}</div>
        </div>
      </div>

      {/* Filters & Report Download */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "20px",
          border: "1.5px solid #e2e8f0",
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          {(["ALL", ...STATUS_OPTIONS] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className="admin-studio-btn sm"
                style={active ? { background: LOGO_GRADIENT, borderColor: "transparent", color: "#ffffff" } : undefined}
              >
                {st === "ALL" ? `All (${feedbackList.length})` : `${st} (${countByStatus(st)})`}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="text"
            className="admin-studio-input"
            placeholder="Search student, phone, college, event..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: "250px" }}
          />
          <button
            type="button"
            onClick={handleDownloadReport}
            disabled={feedbackList.length === 0}
            className="admin-studio-btn sm"
            style={{ borderColor: "rgba(16,185,129,0.4)", color: "#059669", background: "#ecfdf5" }}
          >
            Download Feedback Report (.xlsx)
          </button>
        </div>
      </div>

      {/* Student Feedback Table */}
      <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "20px", overflowX: "auto" }}>
        {loading ? (
          <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>Loading student feedback submissions...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: "44px 20px", textAlign: "center", color: "#64748b" }}>
            No student feedback responses matched your filter.
          </div>
        ) : (
          <table style={{ width: "100%", minWidth: "820px", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1.5px solid #e2e8f0", color: "#64748b", fontSize: "11px", fontWeight: 800, textTransform: "uppercase" }}>
                <th style={{ padding: "12px 14px" }}>Student &amp; College</th>
                <th style={{ padding: "12px 14px" }}>Contact (Call / Email)</th>
                <th style={{ padding: "12px 14px" }}>Event / Programme</th>
                <th style={{ padding: "12px 14px" }}>Submitted Date</th>
                <th style={{ padding: "12px 14px" }}>Follow-Up Status</th>
                <th style={{ padding: "12px 14px", textAlign: "right" }}>Response</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const st = item.followUpStatus || "Not Contacted";
                return (
                  <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 14px" }}>
                      <strong style={{ color: "#0f172a", fontSize: "14px" }}>{item.userName}</strong>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>{item.collegeName || "College not provided"}</div>
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ fontSize: "12.5px", color: "#334155" }}>{item.userEmail}</div>
                      {item.phone ? (
                        <a
                          href={`tel:${item.phone}`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            marginTop: "3px",
                            fontSize: "12px",
                            fontWeight: 800,
                            color: "#2563EB",
                            textDecoration: "none",
                          }}
                        >
                          📞 {item.phone} (Call)
                        </a>
                      ) : (
                        <span style={{ fontSize: "11.5px", color: "#94a3b8" }}>No phone</span>
                      )}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <strong style={{ color: "#7C3AED" }}>{item.eventName}</strong>
                      <div style={{ fontSize: "11.5px", color: "#64748b" }}>{item.activityType || "Event"}</div>
                    </td>
                    <td style={{ padding: "12px 14px", color: "#475569" }}>
                      {new Date(item.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <select
                        value={st}
                        disabled={updatingId === item.id}
                        onChange={(e) => handleUpdateStatus(item.id, e.target.value as FollowUpStatus)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: "8px",
                          border: "1.5px solid #cbd5e1",
                          fontSize: "12px",
                          fontWeight: 700,
                          background: st === "Resolved" ? "#ecfdf5" : st === "Contacted" ? "#eff6ff" : "#fffbeb",
                          color: st === "Resolved" ? "#059669" : st === "Contacted" ? "#1d4ed8" : "#b45309",
                          cursor: "pointer",
                        }}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedItem(item);
                          setAdminNotesDraft(item.adminNotes || "");
                        }}
                        className="admin-studio-btn sm"
                        style={{ background: LOGO_GRADIENT, borderColor: "transparent", color: "#ffffff" }}
                      >
                        View All Answers →
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal: Full 10 Answers + Call Notes */}
      {selectedItem && (
        <div
          onClick={() => setSelectedItem(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(15, 23, 42, 0.68)",
            backdropFilter: "blur(10px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-animate-in"
            style={{
              background: "#ffffff",
              borderRadius: "24px",
              border: "1.5px solid #e2e8f0",
              maxWidth: "740px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "28px",
              boxShadow: "0 28px 70px rgba(15, 23, 42, 0.32)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "18px" }}>
              <div>
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase" }}>
                  Feedback ID: {selectedItem.id} • {selectedItem.eventName}
                </span>
                <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, margin: "4px 0 0", color: "#0f172a" }}>
                  {selectedItem.userName} ({selectedItem.collegeName || "Student"})
                </h3>
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", fontSize: "13px", color: "#475569", marginTop: "6px" }}>
                  <span>Email: <strong>{selectedItem.userEmail}</strong></span>
                  {selectedItem.phone && (
                    <a href={`tel:${selectedItem.phone}`} style={{ fontWeight: 800, color: "#2563EB", textDecoration: "none" }}>
                      📞 Call {selectedItem.phone}
                    </a>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                style={{ background: "#f1f5f9", border: "none", width: "34px", height: "34px", borderRadius: "50%", cursor: "pointer", fontWeight: 800 }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" }}>
              {[
                { q: "1. Overall Opinion of UGHAM", a: selectedItem.answers?.q1_opinion, reason: selectedItem.answers?.q1_reason },
                { q: "2. Future Event Types Requested", a: (selectedItem.answers?.q2_futureEvents || []).join(", "), reason: selectedItem.answers?.q2_other },
                { q: "3. Encourages Students to Explore Interests?", a: selectedItem.answers?.q3_exploreOpportunities, reason: selectedItem.answers?.q3_reason },
                { q: "4. Would Recommend UGHAM?", a: selectedItem.answers?.q4_recommend, reason: selectedItem.answers?.q4_reason },
                { q: "5. Useful for Skill Development?", a: selectedItem.answers?.q5_skillDevelopment, reason: selectedItem.answers?.q5_reason },
                { q: "6. Expectations from UGHAM", a: selectedItem.answers?.q6_expectations },
                { q: "7. Additional App Features Requested", a: selectedItem.answers?.q7_appFeatures },
                { q: "8. New Ideas & Suggestions", a: selectedItem.answers?.q8_ideas || selectedItem.comment },
              ].map((row) => (
                <div key={row.q} style={{ padding: "12px 14px", borderRadius: "12px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#7C3AED", marginBottom: "4px" }}>{row.q}</div>
                  <div style={{ fontSize: "13.5px", fontWeight: 600, color: "#0f172a" }}>{row.a || "No response"}</div>
                  {row.reason && (
                    <div style={{ fontSize: "12.5px", color: "#475569", marginTop: "4px", fontStyle: "italic" }}>
                      Detail: {row.reason}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Follow-up status & Call conversation notes */}
            <div style={{ padding: "16px", borderRadius: "16px", background: "#faf5ff", border: "1.5px solid #e9d5ff", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ fontSize: "12.5px", fontWeight: 800, color: "#4c1d95" }}>Admin Call Follow-Up &amp; Status</div>
              <textarea
                rows={2}
                className="admin-studio-textarea"
                placeholder="Log conversation summary after calling the student..."
                value={adminNotesDraft}
                onChange={(e) => setAdminNotesDraft(e.target.value)}
              />
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {STATUS_OPTIONS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={updatingId === selectedItem.id}
                    onClick={() => handleUpdateStatus(selectedItem.id, st, adminNotesDraft)}
                    className="admin-studio-btn sm"
                    style={
                      (selectedItem.followUpStatus || "Not Contacted") === st
                        ? { background: LOGO_GRADIENT, borderColor: "transparent", color: "#ffffff" }
                        : { background: "#ffffff" }
                    }
                  >
                    Mark as {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
