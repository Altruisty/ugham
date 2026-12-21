"use client";

import { useEffect, useState } from "react";
import type { EventEditionRecord } from "@/lib/editions";

interface AdminDocumentsTabProps {
  edition: EventEditionRecord | null;
  scope: string;
  accentHex: string;
  accentGrad: string;
  onRefreshAll: () => Promise<void>;
}

const DOC_SLOTS = [
  { key: "brochureUrl", label: "Event Brochure", desc: "Official PDF/brochure shared on Events Hub & Student Portal", accept: ".pdf,.png,.jpg,.jpeg" },
  { key: "guideBookUrl", label: "Official Guide Book", desc: "Complete rulebook, round deliverables & judging rubric", accept: ".pdf,.doc,.docx" },
  { key: "round1SamplePptUrl", label: "Round 1 Sample PPT Template", desc: "Downloadable PPT template required for Round 1 submission", accept: ".ppt,.pptx,.pdf" },
  { key: "round2SamplePptUrl", label: "Round 2 Sample PPT Template", desc: "Prototype design & system architecture PPT template", accept: ".ppt,.pptx,.pdf" },
  { key: "round2SampleVideoUrl", label: "Round 2 Sample Video", desc: "Reference walkthrough video file or YouTube/Drive URL", accept: ".mp4,.mov,.webm" },
  { key: "finaleGuideUrl", label: "Grand Finale Guide Book", desc: "Venue reporting rules, hardware setup & finale preparation guide", accept: ".pdf,.doc,.docx" },
  { key: "finaleSamplePptUrl", label: "Grand Finale Sample PPT Template", desc: "Final jury presentation deck format for shortlisted finalists", accept: ".ppt,.pptx,.pdf" },
] as const;

type DocKey = (typeof DOC_SLOTS)[number]["key"];

export default function AdminDocumentsTab({
  edition,
  scope,
  accentHex,
  accentGrad,
  onRefreshAll,
}: AdminDocumentsTabProps) {
  const [urls, setUrls] = useState<Record<DocKey, string>>({
    brochureUrl: "",
    guideBookUrl: "",
    round1SamplePptUrl: "",
    round2SamplePptUrl: "",
    round2SampleVideoUrl: "",
    finaleGuideUrl: "",
    finaleSamplePptUrl: "",
  });
  const [uploadingKey, setUploadingKey] = useState<DocKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const m = edition?.metadata || {};
    setUrls({
      brochureUrl: m.brochureUrl || "",
      guideBookUrl: m.guideBookUrl || "",
      round1SamplePptUrl: m.round1SamplePptUrl || "",
      round2SamplePptUrl: m.round2SamplePptUrl || "",
      round2SampleVideoUrl: m.round2SampleVideoUrl || "",
      finaleGuideUrl: m.finaleGuideUrl || "",
      finaleSamplePptUrl: m.finaleSamplePptUrl || "",
    });
  }, [edition]);

  const handleFileUpload = async (key: DocKey, file: File) => {
    setUploadingKey(key);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", "documents");
      fd.append("eventScope", scope);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || "Upload failed");
      } else {
        setUrls((prev) => ({ ...prev, [key]: data.url }));
        setMsg(`Uploaded ${file.name}. Click "Save All Documents" to publish.`);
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
          ...urls,
        },
      };
      const res = await fetch("/api/events/editions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setMsg("All event documents saved and synced live to the Student Portal!");
        await onRefreshAll();
      } else {
        alert("Failed saving document URLs.");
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
            Event Documents &amp; Templates Upload
          </h3>
          <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "#64748b" }}>
            Upload official brochures, guide books, sample PPTs, and video guides one by one. Preview &amp; download live links immediately.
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
          {saving ? "Saving..." : "Save All Documents ✓"}
        </button>
      </div>

      {msg && (
        <div style={{ padding: "12px 16px", borderRadius: "12px", background: "#f0fdf4", border: "1px solid #86efac", color: "#15803d", fontSize: "13px", fontWeight: 700 }}>
          ✓ {msg}
        </div>
      )}

      {/* Big Premium Upload Boxes Stacked One by One */}
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {DOC_SLOTS.map((slot, idx) => {
          const val = urls[slot.key];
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
                    Document 0{idx + 1}
                  </span>
                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18.5px", fontWeight: 900, color: "#0f172a", margin: "2px 0 4px 0" }}>
                    {slot.label}
                  </h4>
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>{slot.desc}</p>
                </div>

                {val && (
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <a
                      href={val}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="admin-studio-btn sm"
                      style={{ textDecoration: "none", color: accentHex, borderColor: accentHex }}
                    >
                      View Document ↗
                    </a>
                    <a
                      href={`${val}${val.includes("?") ? "&" : "?"}download=1`}
                      download
                      className="admin-studio-btn sm"
                      style={{ textDecoration: "none", background: accentGrad, color: "#ffffff", borderColor: "transparent" }}
                    >
                      Download ↓
                    </a>
                  </div>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", alignItems: "center" }}>
                <input
                  type="text"
                  className="admin-studio-input"
                  placeholder="Paste Drive/public URL or upload file on right..."
                  value={val}
                  onChange={(e) => setUrls((prev) => ({ ...prev, [slot.key]: e.target.value }))}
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
                  <span>{isUploading ? "Uploading..." : `Upload ${slot.label}`}</span>
                  <input
                    type="file"
                    accept={slot.accept}
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload(slot.key, f);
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
