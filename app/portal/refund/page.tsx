"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import CustomSelect from "@/components/CustomSelect";
import { UghamLoader } from "@/components/UghamLoader";

interface PortalReg {
  id: string;
  event_name: string;
  team_name: string;
  amount_paid: number;
  payment_id: string;
  is_past_event?: boolean;
  refund_status?: "none" | "pending" | "refunded" | "rejected";
}

interface RefundItem {
  id: string;
  registrationId: string;
  teamName: string;
  eventName: string;
  amount: number;
  reason: string;
  notes?: string;
  upiId: string;
  status: "pending" | "refunded" | "rejected";
  paymentMethod?: string;
  referenceId?: string;
  requestedAt: string;
  processedAt?: string;
}

const REFUND_REASONS = [
  { value: "Schedule Conflict", label: "Schedule Conflict" },
  { value: "Academic Exam Overlap", label: "Academic Exam Overlap" },
  { value: "Team Member Unavailable", label: "Team Member Unavailable" },
  { value: "Personal / Medical Emergency", label: "Personal / Medical Emergency" },
  { value: "Duplicate Payment", label: "Duplicate Payment" },
  { value: "Change of Mind", label: "Change of Mind" },
  { value: "Other", label: "Other Reason" },
];

function isBeforeRound1Start(eventName: string): boolean {
  const isSp = String(eventName || "").toLowerCase().includes("shepitch");
  const r1StartIso = isSp ? "2027-03-01T09:00:00+05:30" : "2027-01-22T09:00:00+05:30";
  return Date.now() < new Date(r1StartIso).getTime();
}

function displayEventTitle(slug: string): string {
  const s = (slug || "").toLowerCase();
  if (s.includes("shepitch_coimbatore")) return "ShePitch Coimbatore Edition";
  if (s.includes("shepitch")) return "ShePitch Chennai Edition 2";
  if (s.includes("hackpick")) return "HackPick Chennai Edition";
  return slug.replace(/_/g, " ");
}

export default function RefundRequestPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState("");
  const [regs, setRegs] = useState<PortalReg[]>([]);
  const [refunds, setRefunds] = useState<RefundItem[]>([]);
  const [selectedRegId, setSelectedRegId] = useState("");
  const [reason, setReason] = useState("Schedule Conflict");
  const [notes, setNotes] = useState("");
  const [upiId, setUpiId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const loadData = async (email: string) => {
    try {
      const [regRes, refRes] = await Promise.all([
        fetch(`/api/portal/registrations?email=${encodeURIComponent(email)}`),
        fetch(`/api/portal/refund?email=${encodeURIComponent(email)}`),
      ]);
      const regData = await regRes.json();
      const refData = await refRes.json();
      const loadedRegs: PortalReg[] = Array.isArray(regData.registrations)
        ? regData.registrations.filter((r: PortalReg) => !r.is_past_event)
        : [];
      setRegs(loadedRegs);
      if (loadedRegs.length > 0 && !selectedRegId) {
        const eligible = loadedRegs.find(
          (r) => isBeforeRound1Start(r.event_name) && r.refund_status !== "refunded"
        );
        setSelectedRegId((eligible || loadedRegs[0]).id);
      }
      if (Array.isArray(refData.refunds)) setRefunds(refData.refunds);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const raw = sessionStorage.getItem("ugham_portal_user");
    if (!raw) {
      router.push("/login");
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      setUserEmail(parsed.email || "");
      if (Array.isArray(parsed.registrations)) {
        const act = parsed.registrations.filter((r: PortalReg) => !r.is_past_event);
        setRegs(act);
        if (act[0]) setSelectedRegId(act[0].id);
      }
      if (parsed.email) {
        void loadData(parsed.email);
      } else {
        setLoading(false);
      }
    } catch {
      router.push("/login");
    }
  }, [router]);

  const selectedReg = regs.find((r) => r.id === selectedRegId) || null;
  const eligibleBeforeR1 = selectedReg ? isBeforeRound1Start(selectedReg.event_name) : false;
  const existingForSelected = refunds.find((r) => r.registrationId === selectedRegId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReg) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/portal/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationId: selectedReg.id,
          reason,
          notes: notes.trim(),
          upiId: upiId.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ ok: false, msg: data.error || "Unable to submit refund request." });
      } else {
        setFeedback({
          ok: true,
          msg: data.message || "Refund request submitted successfully!",
        });
        setNotes("");
        setUpiId("");
        await loadData(userEmail);
      }
    } catch (err: any) {
      setFeedback({ ok: false, msg: err.message || "Connection error." });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff" }}>
        <UghamLoader size="lg" />
      </div>
    );
  }

  return (
    <main
      className="portal-main-shell"
      style={{
        minHeight: "100vh",
        background: "#f8fafc",
        padding: "148px 20px 80px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: "820px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "22px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <Link
            href="/portal"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "9px 16px",
              borderRadius: "10px",
              background: "#ffffff",
              border: "1.5px solid #e2e8f0",
              color: "#334155",
              fontSize: "13px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            ← Back to Dashboard
          </Link>
        </div>

        <div
          style={{
            background: "#ffffff",
            borderRadius: "24px",
            border: "1.5px solid #e2e8f0",
            padding: "clamp(20px, 4vw, 32px)",
            boxShadow: "0 10px 30px rgba(15, 23, 42, 0.04)",
          }}
        >
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: "6px" }}>
            Student Registration Support
          </span>
          <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(24px, 4vw, 30px)", fontWeight: 900, color: "#0f172a", margin: "0 0 8px 0" }}>
            Raise Refund Payment Request
          </h1>
          <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 24px 0", lineHeight: 1.6 }}>
            Refund requests can be raised strictly <strong>before Round 1 starts</strong>. Once approved and paid to your UPI ID, every member of your squad will receive an official email confirmation.
          </p>

          {regs.length === 0 ? (
            <div style={{ padding: "32px 20px", borderRadius: "14px", background: "#f8fafc", border: "1.5px dashed #cbd5e1", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
              You do not have any active event registrations eligible for a refund request.
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 800, color: "#334155", display: "block", marginBottom: "6px", textTransform: "uppercase" }}>
                  Select Enrolled Event *
                </label>
                <CustomSelect
                  options={regs.map((r) => ({
                    value: r.id,
                    label: `${displayEventTitle(r.event_name)} — Team ${r.team_name} (₹${r.amount_paid})`,
                  }))}
                  value={selectedRegId}
                  onChange={(val) => {
                    setSelectedRegId(val);
                    setFeedback(null);
                  }}
                />
              </div>

              {selectedReg && (
                <div style={{ padding: "14px 16px", borderRadius: "12px", background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", fontSize: "13px" }}>
                  <div>
                    <div style={{ fontWeight: 800, color: "#0f172a" }}>Team: {selectedReg.team_name}</div>
                    <div style={{ color: "#64748b", fontSize: "12px" }}>Payment ID: {selectedReg.payment_id}</div>
                  </div>
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#059669" }}>
                    ₹{selectedReg.amount_paid}
                  </div>
                </div>
              )}

              {!eligibleBeforeR1 ? (
                <div style={{ padding: "14px 16px", borderRadius: "12px", background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", fontSize: "13.5px", fontWeight: 700 }}>
                  Refund window has closed because Round 1 has already started for this event.
                </div>
              ) : existingForSelected ? (
                <div style={{ padding: "14px 16px", borderRadius: "12px", background: existingForSelected.status === "refunded" ? "#f0fdf4" : "#fffbeb", border: existingForSelected.status === "refunded" ? "1px solid #86efac" : "1px solid #fcd34d", color: existingForSelected.status === "refunded" ? "#15803d" : "#b45309", fontSize: "13.5px", fontWeight: 700 }}>
                  {existingForSelected.status === "refunded"
                    ? `Refund Completed (₹${existingForSelected.amount}) via ${existingForSelected.paymentMethod || "UPI"} — Ref: ${existingForSelected.referenceId || "Processed"}.`
                    : `Refund request (${existingForSelected.id}) is currently PENDING review for UPI ID: ${existingForSelected.upiId}.`}
                </div>
              ) : (
                <>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 800, color: "#334155", display: "block", marginBottom: "6px", textTransform: "uppercase" }}>
                      Reason for Refund *
                    </label>
                    <CustomSelect
                      options={REFUND_REASONS}
                      value={reason}
                      onChange={setReason}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 800, color: "#334155", display: "block", marginBottom: "6px", textTransform: "uppercase" }}>
                      Your UPI ID (For Refund Transfer) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. studentname@okaxis / 9876543210@ybl"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="admin-studio-input"
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 800, color: "#334155", display: "block", marginBottom: "6px", textTransform: "uppercase" }}>
                      Additional Details (Optional)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Explain your reason briefly if helpful..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="admin-studio-input"
                      style={{ resize: "vertical", minHeight: "88px", paddingTop: "10px" }}
                    />
                  </div>

                  {feedback && (
                    <div
                      style={{
                        padding: "12px 16px",
                        borderRadius: "10px",
                        background: feedback.ok ? "#f0fdf4" : "#fef2f2",
                        border: feedback.ok ? "1px solid #86efac" : "1px solid #fecaca",
                        color: feedback.ok ? "#15803d" : "#dc2626",
                        fontSize: "13px",
                        fontWeight: 700,
                      }}
                    >
                      {feedback.msg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      padding: "14px 22px",
                      borderRadius: "12px",
                      border: "none",
                      background: "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)",
                      color: "#ffffff",
                      fontSize: "14.5px",
                      fontWeight: 800,
                      cursor: submitting ? "not-allowed" : "pointer",
                      opacity: submitting ? 0.7 : 1,
                    }}
                  >
                    {submitting ? "Submitting Refund Request..." : "Raise Refund Request →"}
                  </button>
                </>
              )}
            </form>
          )}
        </div>

        {/* Refund History */}
        {refunds.length > 0 && (
          <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px" }}>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, color: "#0f172a", margin: "0 0 14px 0" }}>
              Your Refund Requests ({refunds.length})
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {refunds.map((rf) => (
                <div
                  key={rf.id}
                  style={{
                    padding: "14px 16px",
                    borderRadius: "12px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "10px",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, color: "#0f172a", fontSize: "14px" }}>
                      {displayEventTitle(rf.eventName)} — {rf.teamName}
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                      Reason: {rf.reason} • UPI: <strong>{rf.upiId}</strong>
                    </div>
                    {rf.referenceId && (
                      <div style={{ fontSize: "12px", color: "#059669", fontWeight: 700, marginTop: "2px" }}>
                        Paid via {rf.paymentMethod} • Ref: {rf.referenceId}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "16px", fontWeight: 900, color: "#0f172a" }}>₹{rf.amount}</div>
                    <span
                      style={{
                        display: "inline-block",
                        marginTop: "4px",
                        fontSize: "10.5px",
                        fontWeight: 800,
                        padding: "3px 10px",
                        borderRadius: "999px",
                        textTransform: "uppercase",
                        background: rf.status === "refunded" ? "#dcfce7" : "#fef3c7",
                        color: rf.status === "refunded" ? "#15803d" : "#b45309",
                      }}
                    >
                      {rf.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
