"use client";

import { useEffect, useState } from "react";
import type { EventEditionRecord } from "@/lib/editions";

interface AdminCertificatesTabProps {
  edition: EventEditionRecord | null;
  scope: string;
  accentHex: string;
  accentGrad: string;
  onRefreshAll: () => Promise<void>;
}

const CERT_SLOTS = [
  { key: "participation", label: "Participation Certificate Template", desc: "Issued to Round 1 participants" },
  { key: "appreciation", label: "Appreciation Certificate Template", desc: "Issued to Round 2 shortlisted squads" },
  { key: "excellence", label: "Team of Excellence / Finalist Certificate Template", desc: "Issued to Grand Finale finalists" },
  { key: "winner", label: "Winner Certificate Template (1st / 2nd / 3rd)", desc: "Official podium winner certificate design" },
  { key: "womensAward", label: "Women's Only Category Award Certificate", desc: "Special category recognition template" },
  { key: "internship", label: "Internship Selection / Completion Letter Template", desc: "Stipend & project internship certificate template" },
] as const;

type CertKey = (typeof CERT_SLOTS)[number]["key"];

export default function AdminCertificatesTab({
  edition,
  scope,
  accentHex,
  accentGrad,
  onRefreshAll,
}: AdminCertificatesTabProps) {
  const [templates, setTemplates] = useState<Record<CertKey, string>>({
    participation: "",
    appreciation: "",
    excellence: "",
    winner: "",
    womensAward: "",
    internship: "",
  });
  const [uploadingKey, setUploadingKey] = useState<CertKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const ct = edition?.metadata?.certificateTemplates || {};
    setTemplates({
      participation: ct.participation || "",
      appreciation: ct.appreciation || "",
      excellence: ct.excellence || "",
      winner: ct.winner || "",
      womensAward: ct.womensAward || "",
      internship: ct.internship || "",
    });
  }, [edition]);

  const handleUpload = async (key: CertKey, file: File) => {
    setUploadingKey(key);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", "certificates");
      fd.append("eventScope", scope);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || "Upload failed");
      } else {
        setTemplates((prev) => ({ ...prev, [key]: data.url }));
        setMsg(`Uploaded ${file.name}. Click "Save All Templates" to publish.`);
      }
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSave = async () => {
    if (!edition) return;
    setSaving(true);
    setMsg("");
    try {
      const updated: EventEditionRecord = {
        ...edition,
        metadata: {
          ...(edition.metadata || {}),
          certificateTemplates: templates,
        },
      };
      const res = await fetch("/api/events/editions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setMsg("All certificate templates saved successfully!");
        await onRefreshAll();
      } else {
        alert("Failed saving certificate templates.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (!edition) {
    return <div style={{ padding: "32px", background: "#fff", borderRadius: "18px", border: "1px solid #e2e8f0" }}>No edition found for this event.</div>;
  }

  return (
    <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
            Certificate Templates Upload
          </h3>
          <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "#64748b" }}>
            Upload high-resolution PNG, JPG, or PDF certificate templates for each round &amp; recognition tier.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          style={{
            padding: "12px 24px",
            borderRadius: "12px",
            border: "none",
            background: accentGrad,
            color: "#ffffff",
            fontSize: "14px",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          {saving ? "Saving..." : "Save All Templates ✓"}
        </button>
      </div>

      {msg && (
        <div style={{ padding: "12px 16px", borderRadius: "12px", background: "#f0fdf4", border: "1px solid #86efac", color: "#15803d", fontSize: "13px", fontWeight: 700 }}>
          ✓ {msg}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {CERT_SLOTS.map((slot, idx) => {
          const val = templates[slot.key];
          const isImage = /\.(png|jpg|jpeg|webp)$/i.test(val);
          const isUploading = uploadingKey === slot.key;
          return (
            <div
              key={slot.key}
              style={{
                padding: "22px 24px",
                borderRadius: "18px",
                background: "#f8fafc",
                border: "1.5px solid #e2e8f0",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <span style={{ fontSize: "10.5px", fontWeight: 800, color: accentHex, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    Template 0{idx + 1}
                  </span>
                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18.5px", fontWeight: 900, color: "#0f172a", margin: "2px 0 4px 0" }}>
                    {slot.label}
                  </h4>
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>{slot.desc}</p>
                </div>
                {val && (
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <a href={val} target="_blank" rel="noopener noreferrer" className="admin-studio-btn sm" style={{ textDecoration: "none", color: accentHex, borderColor: accentHex }}>
                      View Template ↗
                    </a>
                    <a href={val} download className="admin-studio-btn sm" style={{ textDecoration: "none", background: accentGrad, color: "#ffffff", borderColor: "transparent" }}>
                      Download ↓
                    </a>
                  </div>
                )}
              </div>

              {isImage && val && (
                <div style={{ maxWidth: "320px", borderRadius: "12px", overflow: "hidden", border: "1.5px solid #cbd5e1", background: "#ffffff" }}>
                  <img src={val} alt={slot.label} style={{ width: "100%", height: "auto", display: "block" }} />
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", alignItems: "center" }}>
                <input
                  type="text"
                  className="admin-studio-input"
                  placeholder="Template URL or upload image/PDF..."
                  value={val}
                  onChange={(e) => setTemplates((prev) => ({ ...prev, [slot.key]: e.target.value }))}
                />
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    minHeight: "48px",
                    padding: "10px 18px",
                    borderRadius: "12px",
                    border: `2px dashed ${accentHex}`,
                    background: "#ffffff",
                    color: accentHex,
                    fontSize: "13.5px",
                    fontWeight: 800,
                    cursor: isUploading ? "wait" : "pointer",
                    boxSizing: "border-box",
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span>{isUploading ? "Uploading..." : "Upload Certificate Template"}</span>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.pdf,.webp"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUpload(slot.key, f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
