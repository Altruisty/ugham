"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import AdminPagination from "@/components/admin/AdminPagination";

interface AdminStudentRow {
  email: string;
  username: string;
  name: string;
  source: string;
  passwordStatus: "Custom Password Set" | "Default (UGHAM2026)";
  passwordUpdatedAt?: string;
}

export default function AdminWarningStudentsPanel() {
  const [mounted, setMounted] = useState(false);
  const [students, setStudents] = useState<AdminStudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Edit Modal State
  const [editing, setEditing] = useState<AdminStudentRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editPass, setEditPass] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/students");
      const data = await res.json();
      if (data.success && Array.isArray(data.students)) {
        setStudents(data.students);
      }
    } catch {
      setErr("Failed to load student accounts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStudents();
  }, []);

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.source.toLowerCase().includes(q)
    );
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openEdit = (s: AdminStudentRow) => {
    setEditing(s);
    setEditName(s.name);
    setEditPass("");
    setErr("");
    setMsg("");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    setErr("");
    setMsg("");
    try {
      const res = await fetch("/api/admin/students", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: editing.email,
          name: editName.trim(),
          newPassword: editPass.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setErr(data.error || "Update failed.");
      } else {
        setMsg(data.message || "Student updated!");
        setEditing(null);
        await loadStudents();
      }
    } catch {
      setErr("Network error while updating student.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: AdminStudentRow) => {
    if (!window.confirm(`Delete student credentials & profile for "${s.email}" (${s.name})?`)) return;
    setErr("");
    setMsg("");
    try {
      const res = await fetch(`/api/admin/students?email=${encodeURIComponent(s.email)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!data.success) {
        setErr(data.error || "Delete failed.");
      } else {
        setMsg(data.message || "Student record deleted.");
        await loadStudents();
      }
    } catch {
      setErr("Network error while deleting student.");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <strong style={{ fontSize: "15px", color: "#0f172a" }}>
            All Student Accounts ({filtered.length})
          </strong>
          <div style={{ fontSize: "12px", color: "#64748b" }}>
            Passwords are encrypted securely; use <strong>Edit</strong> to update a student&apos;s name or reset their password.
          </div>
        </div>
        <input
          type="text"
          className="admin-studio-input"
          placeholder="Search student name, email, team..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          style={{ maxWidth: "280px" }}
        />
      </div>

      {err && (
        <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#fef2f2", border: "1.5px solid #fecaca", color: "#dc2626", fontSize: "13px", fontWeight: 700 }}>
          {err}
        </div>
      )}
      {msg && (
        <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#ecfdf5", border: "1.5px solid #a7f3d0", color: "#065f46", fontSize: "13px", fontWeight: 700 }}>
          ✓ {msg}
        </div>
      )}

      {loading ? (
        <div style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>Loading student accounts...</div>
      ) : paged.length === 0 ? (
        <div style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>No students matched your search.</div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: "700px", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1.5px solid #e2e8f0", color: "#64748b", fontSize: "11px", fontWeight: 800, textTransform: "uppercase" }}>
                <th style={{ padding: "12px 14px" }}>Student Name</th>
                <th style={{ padding: "12px 14px" }}>Username / Email</th>
                <th style={{ padding: "12px 14px" }}>Password Status</th>
                <th style={{ padding: "12px 14px" }}>Source / Team</th>
                <th style={{ padding: "12px 14px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((s) => (
                <tr key={s.email} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "12px 14px" }}>
                    <strong style={{ color: "#0f172a" }}>{s.name}</strong>
                  </td>
                  <td style={{ padding: "12px 14px", color: "#334155" }}>
                    <code>{s.username}</code>
                  </td>
                  <td style={{ padding: "12px 14px" }}>
                    <span
                      style={{
                        padding: "3px 9px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 800,
                        background: s.passwordStatus === "Custom Password Set" ? "#dcfce7" : "#fef3c7",
                        color: s.passwordStatus === "Custom Password Set" ? "#15803d" : "#b45309",
                      }}
                    >
                      {s.passwordStatus}
                    </span>
                  </td>
                  <td style={{ padding: "12px 14px", color: "#64748b" }}>{s.source}</td>
                  <td style={{ padding: "12px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="admin-studio-btn sm"
                      style={{ marginRight: "6px", color: "#7C3AED", borderColor: "#c4b5fd", background: "#f5f3ff" }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(s)}
                      className="admin-studio-btn sm"
                      style={{ color: "#dc2626", borderColor: "#fecaca", background: "#fef2f2" }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminPagination
        currentPage={page}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {/* Centered Blurred Edit Student Modal */}
      {mounted && editing && createPortal(
        <div
          onClick={() => setEditing(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.62)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveEdit}
            style={{
              width: "100%",
              maxWidth: "460px",
              background: "#ffffff",
              borderRadius: "22px",
              padding: "26px",
              boxShadow: "0 28px 70px rgba(15, 23, 42, 0.34)",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
              Edit Student Account
            </h3>
            <div style={{ fontSize: "12.5px", color: "#64748b" }}>
              Username / Email: <strong>{editing.email}</strong>
            </div>

            <div>
              <label className="admin-studio-label">Student Name</label>
              <input
                type="text"
                className="admin-studio-input"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="admin-studio-label">Set New Password (leave blank to keep unchanged)</label>
              <input
                type="text"
                className="admin-studio-input"
                placeholder="Minimum 6 characters..."
                value={editPass}
                onChange={(e) => setEditPass(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "6px" }}>
              <button type="button" onClick={() => setEditing(null)} className="admin-studio-btn">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="admin-studio-btn"
                style={{ background: "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)", color: "#ffffff", borderColor: "transparent" }}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}
