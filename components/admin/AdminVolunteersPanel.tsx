"use client";

import { useEffect, useState } from "react";
import CustomSelect from "@/components/CustomSelect";
import AdminPagination from "@/components/admin/AdminPagination";
import type { EventEditionRecord } from "@/lib/editions";

interface VolunteerRecord {
  id: string;
  eventSlug: string;
  name: string;
  email: string;
  username: string;
  password: string;
  roleLabel: string;
  status: "active" | "disabled";
  createdAt?: string;
}

interface AdminVolunteersPanelProps {
  editions: EventEditionRecord[];
}

const DEFAULT_EVENTS = [
  { slug: "hackpick", label: "HackPick Chennai Edition" },
  { slug: "shepitch_chennai", label: "ShePitch Chennai Edition 2" },
  { slug: "shepitch_coimbatore", label: "ShePitch Coimbatore Edition" },
];

export default function AdminVolunteersPanel({ editions }: AdminVolunteersPanelProps) {
  const eventOptions = (() => {
    const map = new Map<string, string>();
    const seenLabels = new Set<string>();
    for (const d of DEFAULT_EVENTS) {
      map.set(d.slug, d.label);
      seenLabels.add(d.label.trim().toLowerCase());
    }
    for (const ed of editions) {
      const lbl = (ed.title || ed.slug || "").trim();
      const key = lbl.toLowerCase();
      if (ed.slug && !seenLabels.has(key)) {
        map.set(ed.slug, lbl);
        seenLabels.add(key);
      }
    }
    return Array.from(map.entries()).map(([slug, label]) => ({ value: slug, label }));
  })();

  const [selectedEvent, setSelectedEvent] = useState<string>(eventOptions[0]?.value || "hackpick");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;
  const [volunteers, setVolunteers] = useState<VolunteerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // Create form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [roleLabel, setRoleLabel] = useState("QR Scanner Volunteer");

  const loadVolunteers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/volunteers");
      const data = await res.json();
      if (data.success) setVolunteers(data.volunteers || []);
    } catch {
      setErr("Failed to load volunteer logins.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadVolunteers();
  }, []);

  const filtered = volunteers.filter(
    (v) => v.eventSlug === selectedEvent || v.eventSlug === "all"
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    if (!name.trim() || !username.trim() || !password.trim()) {
      setErr("Name, username, and password are required.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/volunteers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventSlug: selectedEvent,
          name: name.trim(),
          email: email.trim(),
          username: username.trim(),
          password: password.trim(),
          roleLabel: roleLabel.trim() || "QR Scanner Volunteer",
          status: "active",
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setErr(data.error || "Could not create volunteer login.");
      } else {
        setVolunteers(data.volunteers || []);
        setName("");
        setEmail("");
        setUsername("");
        setPassword("");
        setMsg("Volunteer login created! Share these credentials with your desk volunteer.");
      }
    } catch {
      setErr("Network error while creating volunteer.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (v: VolunteerRecord) => {
    setErr("");
    setMsg("");
    const nextStatus = v.status === "active" ? "disabled" : "active";
    try {
      const res = await fetch("/api/admin/volunteers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: v.id, status: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setVolunteers(data.volunteers || []);
        setMsg(`Volunteer ${v.name} marked as ${nextStatus}.`);
      }
    } catch {
      setErr("Failed to update volunteer status.");
    }
  };

  const handleDelete = async (v: VolunteerRecord) => {
    if (!window.confirm(`Delete volunteer login "${v.username}" (${v.name})?`)) return;
    setErr("");
    setMsg("");
    try {
      const res = await fetch(`/api/admin/volunteers?id=${encodeURIComponent(v.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setVolunteers(data.volunteers || []);
        setMsg(`Removed volunteer ${v.name}.`);
      }
    } catch {
      setErr("Failed to delete volunteer.");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Header & Event Selector */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "22px",
          border: "1.5px solid #e2e8f0",
          padding: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Desk Check-In Access Management
          </span>
          <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "26px", fontWeight: 900, color: "#0f172a", margin: "4px 0 4px" }}>
            Volunteer Logins
          </h2>
          <p style={{ margin: 0, fontSize: "13.5px", color: "#64748b" }}>
            Select an event below to view or create volunteer QR scanner credentials. Portal URL: <strong>/volunteer-login</strong>
          </p>
        </div>

        <div style={{ minWidth: "280px" }}>
          <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", marginBottom: "6px" }}>
            Select Event
          </label>
          <CustomSelect
            compact
            options={eventOptions}
            value={selectedEvent}
            onChange={(val) => {
              setSelectedEvent(val);
              setPage(1);
            }}
            placeholder="Select Event"
          />
        </div>
      </div>

      {err && (
        <div style={{ padding: "12px 16px", borderRadius: "12px", background: "#fef2f2", border: "1.5px solid #fecaca", color: "#dc2626", fontSize: "13px", fontWeight: 700 }}>
          {err}
        </div>
      )}
      {msg && (
        <div style={{ padding: "12px 16px", borderRadius: "12px", background: "#ecfdf5", border: "1.5px solid #a7f3d0", color: "#065f46", fontSize: "13px", fontWeight: 700 }}>
          ✓ {msg}
        </div>
      )}

      {/* Create Volunteer Form */}
      <form
        onSubmit={handleCreate}
        style={{
          background: "#ffffff",
          borderRadius: "22px",
          border: "1.5px solid #e2e8f0",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
          + Create New Volunteer Login ({eventOptions.find((e) => e.value === selectedEvent)?.label})
        </h3>

        <div className="admin-studio-grid-4">
          <div>
            <label className="admin-studio-label">Volunteer Name *</label>
            <input
              type="text"
              className="admin-studio-input"
              placeholder="e.g. Karthik S."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="admin-studio-label">Email Address</label>
            <input
              type="email"
              className="admin-studio-input"
              placeholder="volunteer@ugham.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="admin-studio-label">Username *</label>
            <input
              type="text"
              className="admin-studio-input"
              placeholder="e.g. hp_desk_01"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="admin-studio-label">Password *</label>
            <input
              type="text"
              className="admin-studio-input"
              placeholder="e.g. VOL@2026"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
          <div style={{ flex: "1 1 240px", maxWidth: "340px" }}>
            <label className="admin-studio-label">Desk / Role Label</label>
            <input
              type="text"
              className="admin-studio-input"
              value={roleLabel}
              onChange={(e) => setRoleLabel(e.target.value)}
              placeholder="QR Scanner Volunteer"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            style={{
              padding: "12px 24px",
              borderRadius: "12px",
              border: "none",
              background: "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)",
              color: "#ffffff",
              fontSize: "14px",
              fontWeight: 800,
              cursor: busy ? "wait" : "pointer",
              alignSelf: "flex-end",
            }}
          >
            {busy ? "Creating..." : "Create Volunteer Login"}
          </button>
        </div>
      </form>

      {/* Event-wise Volunteer List */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "22px",
          border: "1.5px solid #e2e8f0",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
        }}
      >
        <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
          Active &amp; Disabled Volunteers ({filtered.length})
        </h3>

        {loading ? (
          <div style={{ padding: "24px", textAlign: "center", color: "#64748b" }}>Loading volunteers...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: "32px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "14px", border: "1.5px dashed #cbd5e1" }}>
            No volunteer logins created for this event yet. Use the form above to add one.
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
            {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((v) => {
              const active = v.status === "active";
              return (
                <div
                  key={v.id}
                  style={{
                    padding: "18px",
                    borderRadius: "16px",
                    border: active ? "1.5px solid #e2e8f0" : "1.5px solid #fecaca",
                    background: active ? "#f8fafc" : "#fef2f2",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                    <div>
                      <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "17px", color: "#0f172a" }}>{v.name}</strong>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>{v.roleLabel || "QR Scanner Volunteer"}</div>
                    </div>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 800,
                        background: active ? "#dcfce7" : "#fee2e2",
                        color: active ? "#15803d" : "#dc2626",
                        textTransform: "uppercase",
                      }}
                    >
                      {v.status}
                    </span>
                  </div>

                  <div style={{ fontSize: "12.5px", color: "#334155", background: "#ffffff", borderRadius: "10px", padding: "10px 12px", border: "1px solid #e2e8f0" }}>
                    <div>Username: <code><strong>{v.username}</strong></code></div>
                    <div>Password: <code><strong>{v.password}</strong></code></div>
                    {v.email && <div style={{ color: "#64748b", marginTop: "2px" }}>{v.email}</div>}
                  </div>

                  <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                    <button
                      type="button"
                      onClick={() => void handleToggle(v)}
                      style={{
                        flex: 1,
                        padding: "8px 12px",
                        borderRadius: "10px",
                        border: "1.5px solid #cbd5e1",
                        background: "#ffffff",
                        color: active ? "#b45309" : "#059669",
                        fontSize: "12.5px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      {active ? "Disable" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(v)}
                      style={{
                        padding: "8px 14px",
                        borderRadius: "10px",
                        border: "1.5px solid #fecaca",
                        background: "#fef2f2",
                        color: "#dc2626",
                        fontSize: "12.5px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      Delete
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
        />
      </div>
    </div>
  );
}
