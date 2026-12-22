"use client";

import { useEffect, useState } from "react";
import { resolveDocUrl } from "@/lib/docUrl";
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
    finaleGuideUrl: "",
    finaleSamplePptUrl: "",
  });
  const [savedUrls, setSavedUrls] = useState<Record<DocKey, string>>({
    brochureUrl: "",
    guideBookUrl: "",
    round1SamplePptUrl: "",
    round2SamplePptUrl: "",
    finaleGuideUrl: "",
    finaleSamplePptUrl: "",
  });
  const [uploadingKey, setUploadingKey] = useState<DocKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [dirtyKeys, setDirtyKeys] = useState<DocKey[]>([]);

  useEffect(() => {
    const m = edition?.metadata || {};
    const initial: Record<DocKey, string> = {
      brochureUrl: m.brochureUrl || "",
      guideBookUrl: m.guideBookUrl || "",
      round1SamplePptUrl: m.round1SamplePptUrl || "",
      round2SamplePptUrl: m.round2SamplePptUrl || "",
      finaleGuideUrl: m.finaleGuideUrl || "",
      finaleSamplePptUrl: m.finaleSamplePptUrl || "",
    };
    setUrls(initial);
    setSavedUrls(initial);
    setDirtyKeys([]);
  }, [edition]);

  const hasUnsaved =
    dirtyKeys.length > 0 ||
    DOC_SLOTS.some((s) => (urls[s.key] || "") !== (savedUrls[s.key] || ""));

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
        setDirtyKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
        setMsg(`Uploaded "${file.name}" to Cloudflare R2. Remember to click "Save All Documents" below!`);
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
      const normalized: Record<DocKey, string> = { ...urls };
      for (const s of DOC_SLOTS) {
        normalized[s.key] = resolveDocUrl(normalized[s.key]);
      }
      const updated: EventEditionRecord = {
        ...edition,
        metadata: {
          ...(edition.metadata || {}),
          ...normalized,
        },
      };
      const res = await fetch("/api/events/editions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setUrls(normalized);
        setSavedUrls(normalized);
        setDirtyKeys([]);
        setMsg("All event documents saved to database and synced live to the Student Portal!");
        await onRefreshAll();
      } else {
        alert("Failed saving document URLs.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (!edition) {
    return (
      <div style={{ padding: "32px", background: "#fff", borderRadius: "18px", border: "1px solid #e2e8f0" }}>
        No edition found for this event.
      </div>
    );
  }

  return (
    <div
      style={{
        background: "#ffffff",
        borderRadius: "22px",
        border: hasUnsaved ? "2px solid #f59e0b" : "1.5px solid #e2e8f0",
        padding: "24px",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <span style={{ fontSize: "11px", fontWeight: 800, color: accentHex, textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Cloudflare R2 Document Vault
          </span>
          <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "2px 0 0" }}>
            Event Documents &amp; Templates Upload
          </h3>
          <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "#64748b" }}>
            All uploads are stored securely in <strong>Cloudflare R2</strong> and streamed directly through UGHAM.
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
            background: hasUnsaved ? "linear-gradient(135deg, #d97706 0%, #ea580c 100%)" : accentGrad,
            color: "#ffffff",
            fontSize: "14px",
            fontWeight: 800,
            cursor: saving ? "wait" : "pointer",
            boxShadow: hasUnsaved ? "0 8px 22px rgba(217, 119, 6, 0.35)" : undefined,
          }}
        >
          {saving
            ? "Saving..."
            : hasUnsaved
            ? "Save All Documents (Unsaved Changes!) ●"
            : "Save All Documents ✓"}
        </button>
      </div>

      {/* Prominent Unsaved Reminder Banner */}
      {hasUnsaved && (
        <div
          style={{
            padding: "14px 18px",
            borderRadius: "14px",
            background: "#fffbeb",
            border: "1.5px solid #fcd34d",
            color: "#92400e",
            fontSize: "13.5px",
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <span>
            You have uploaded or replaced {dirtyKeys.length || 1} document(s). Please click{" "}
            <strong>Save All Documents</strong> so changes are remembered on the live website.
          </span>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            style={{
              padding: "7px 14px",
              borderRadius: "9px",
              border: "none",
              background: "#d97706",
              color: "#ffffff",
              fontSize: "12.5px",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Save Now →
          </button>
        </div>
      )}

      {msg && (
        <div style={{ padding: "12px 16px", borderRadius: "12px", background: "#f0fdf4", border: "1px solid #86efac", color: "#15803d", fontSize: "13px", fontWeight: 700 }}>
          ✓ {msg}
        </div>
      )}

      {/* Big Premium Upload Boxes Stacked One by One */}
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {DOC_SLOTS.map((slot, idx) => {
          const rawVal = urls[slot.key];
          const viewUrl = resolveDocUrl(rawVal, false);
          const downloadUrl = resolveDocUrl(rawVal, true);
          const isUploading = uploadingKey === slot.key;
          const isDirty = (rawVal || "") !== (savedUrls[slot.key] || "") || dirtyKeys.includes(slot.key);

          return (
            <div
              key={slot.key}
              style={{
                padding: "22px 24px",
                borderRadius: "18px",
                background: isDirty ? "#fffbeb" : "#f8fafc",
                border: isDirty ? "2px solid #f59e0b" : "1.5px solid #e2e8f0",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                transition: "all 0.2s ease",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "10.5px", fontWeight: 800, color: accentHex, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      Document 0{idx + 1}
                    </span>
                    {isDirty ? (
                      <span style={{ fontSize: "10.5px", fontWeight: 800, padding: "2px 9px", borderRadius: "999px", background: "#fef3c7", color: "#b45309", border: "1px solid #fcd34d" }}>
                        ● Unsaved — Click Save All Documents
                      </span>
                    ) : rawVal ? (
                      <span style={{ fontSize: "10.5px", fontWeight: 800, padding: "2px 9px", borderRadius: "999px", background: "#dcfce7", color: "#15803d" }}>
                        ✓ Saved Live
                      </span>
                    ) : null}
                  </div>
                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18.5px", fontWeight: 900, color: "#0f172a", margin: "4px 0 4px 0" }}>
                    {slot.label}
                  </h4>
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>{slot.desc}</p>
                </div>

                {rawVal && (
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <a
                      href={viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="admin-studio-btn sm"
                      style={{ textDecoration: "none", color: accentHex, borderColor: accentHex, background: "#ffffff" }}
                    >
                      View Document ↗
                    </a>
                    <a
                      href={downloadUrl}
                      download
                      className="admin-studio-btn sm"
                      style={{ textDecoration: "none", background: accentGrad, color: "#ffffff", borderColor: "transparent" }}
                    >
                      Download ↓
                    </a>
                  </div>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px", alignItems: "center" }}>
                <input
                  type="text"
                  className="admin-studio-input"
                  value={rawVal}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setUrls((prev) => ({ ...prev, [slot.key]: nextVal }));
                    setDirtyKeys((prev) => (prev.includes(slot.key) ? prev : [...prev, slot.key]));
                  }}
                  placeholder="Uploaded R2 link or paste external URL..."
                />

                <label
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px",
                    padding: "14px 18px",
                    borderRadius: "14px",
                    border: `2px dashed ${isDirty ? "#f59e0b" : accentHex}`,
                    background: "#ffffff",
                    color: accentHex,
                    cursor: isUploading ? "wait" : "pointer",
                    textAlign: "center",
                    transition: "all 0.2s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13.5px", fontWeight: 800 }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    <span>
                      {isUploading
                        ? "Uploading to Cloudflare R2..."
                        : rawVal
                        ? `Click to Replace ${slot.label}`
                        : `Click to Upload ${slot.label}`}
                    </span>
                  </div>
                  <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>
                    Accepted formats: {slot.accept} • Max 25 MB
                  </span>
                  <input
                    type="file"
                    accept={slot.accept}
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload(slot.key, f);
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
