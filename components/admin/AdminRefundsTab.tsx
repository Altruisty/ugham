"use client";

import { useEffect, useState } from "react";
import CustomSelect from "@/components/CustomSelect";
import AdminPagination from "@/components/admin/AdminPagination";
import type { RegistrationRecord, RefundRequestRecord } from "@/lib/db";

interface AdminRefundsTabProps {
  scopeTitle: string;
  accentHex: string;
  accentGrad: string;
  registrations: RegistrationRecord[];
  refunds: RefundRequestRecord[];
  onRefreshAll: () => Promise<void>;
  onRefreshRefunds: () => Promise<void>;
}

const PAYMENT_METHODS = [
  { value: "UPI Transfer", label: "UPI Transfer" },
  { value: "Razorpay Refund", label: "Razorpay Refund" },
  { value: "IMPS / NEFT Bank Transfer", label: "IMPS / NEFT Bank Transfer" },
  { value: "GPay / PhonePe Manual", label: "GPay / PhonePe Manual" },
];

export default function AdminRefundsTab({
  scopeTitle,
  accentHex,
  accentGrad,
  registrations,
  refunds,
  onRefreshAll,
  onRefreshRefunds,
}: AdminRefundsTabProps) {
  const [selectedRefund, setSelectedRefund] = useState<RefundRequestRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("UPI Transfer");
  const [referenceId, setReferenceId] = useState("");
  const [refundAmount, setRefundAmount] = useState<string>("");
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [viewMode, setViewMode] = useState<"pending" | "refunded">("pending");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 4;

  // Direct Admin Refund from All Teams Dropdown
  const [showInitiateModal, setShowInitiateModal] = useState(false);
  const [initiateTeamId, setInitiateTeamId] = useState("");
  const [initiateUpi, setInitiateUpi] = useState("");
  const [initiateReason, setInitiateReason] = useState("Admin-initiated refund");
  const [initiateNotes, setInitiateNotes] = useState("");

  useEffect(() => {
    if (selectedRefund) {
      setRefundAmount(String(selectedRefund.amount || 0));
      setPaymentMethod(selectedRefund.paymentMethod || "UPI Transfer");
      setReferenceId(selectedRefund.referenceId || "");
    }
  }, [selectedRefund]);

  const activeNonRefundedTeams = registrations.filter((r) => r.refund_status !== "refunded");
  const pendingRefunds = refunds.filter((r) => r.status === "pending");
  const completedRefunds = refunds.filter((r) => r.status === "refunded");
  const listToRender = viewMode === "pending" ? pendingRefunds : completedRefunds;

  const handleInitiateRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initiateTeamId || !initiateUpi.trim()) return;
    setProcessing(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "initiate",
          registrationId: initiateTeamId,
          upiId: initiateUpi.trim(),
          reason: initiateReason,
          notes: initiateNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || "Unable to initiate refund.");
      } else {
        setShowInitiateModal(false);
        setInitiateTeamId("");
        setInitiateUpi("");
        setInitiateNotes("");
        await Promise.all([onRefreshRefunds(), onRefreshAll()]);
        if (data.refund) setSelectedRefund(data.refund);
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleCompleteRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRefund || !referenceId.trim()) return;
    setProcessing(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete",
          refundId: selectedRefund.id,
          paymentMethod,
          referenceId: referenceId.trim(),
          amount: Number(refundAmount || selectedRefund.amount),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || "Failed completing refund.");
      } else {
        setStatusMsg(
          `Refund completed for ${selectedRefund.teamName}! Confirmation email sent to ${data.emailsSent || 0}/${data.totalRecipients || 1} team member(s).`
        );
        setSelectedRefund(null);
        await Promise.all([onRefreshRefunds(), onRefreshAll()]);
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
            Refunds Management — {scopeTitle}
          </h3>
          <p style={{ margin: "3px 0 0", fontSize: "13px", color: "#64748b" }}>
            Click any team to process payment &amp; send automatic confirmation email to all members. Refunded teams move out of active Registrations.
          </p>
        </div>

        {/* All Teams Dropdown Button to Select Team to Refund */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <div style={{ minWidth: "240px" }}>
            <CustomSelect
              compact
              options={[
                { value: "", label: "Select team to initiate refund..." },
                ...activeNonRefundedTeams.map((t) => ({
                  value: t.id,
                  label: `${t.team_name} (${t.id} • ₹${t.amount_paid})`,
                })),
              ]}
              value={initiateTeamId}
              onChange={(val) => {
                setInitiateTeamId(val);
                if (val) setShowInitiateModal(true);
              }}
            />
          </div>
        </div>
      </div>

      {statusMsg && (
        <div style={{ padding: "12px 16px", borderRadius: "12px", background: "#f0fdf4", border: "1px solid #86efac", color: "#15803d", fontSize: "13px", fontWeight: 700 }}>
          ✓ {statusMsg}
        </div>
      )}

      {/* Pending vs Refunded Toggle */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button
          type="button"
          className="admin-studio-btn"
          onClick={() => setViewMode("pending")}
          style={viewMode === "pending" ? { background: accentGrad, borderColor: "transparent", color: "#ffffff" } : undefined}
        >
          Pending Requests ({pendingRefunds.length})
        </button>
        <button
          type="button"
          className="admin-studio-btn"
          onClick={() => setViewMode("refunded")}
          style={viewMode === "refunded" ? { background: "#059669", borderColor: "transparent", color: "#ffffff" } : undefined}
        >
          Refunded Payments ({completedRefunds.length})
        </button>
      </div>

      {listToRender.length === 0 ? (
        <div style={{ padding: "38px 20px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "14px", border: "1.5px dashed #cbd5e1" }}>
          {viewMode === "pending"
            ? "No pending refund requests for this event right now."
            : "No completed refunds recorded yet."}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {listToRender.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((rf) => (
            <button
              key={rf.id}
              type="button"
              onClick={() => setSelectedRefund(rf)}
              style={{
                textAlign: "left",
                padding: "16px 20px",
                borderRadius: "14px",
                border: rf.status === "refunded" ? "1.5px solid #86efac" : "1.5px solid #e2e8f0",
                background: rf.status === "refunded" ? "#f0fdf4" : "#f8fafc",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                cursor: "pointer",
                width: "100%",
                boxSizing: "border-box",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <strong style={{ fontSize: "16px", color: "#0f172a" }}>{rf.teamName}</strong>
                  <code style={{ fontSize: "11px", fontWeight: 800, color: accentHex, background: "#ffffff", border: "1px solid #e2e8f0", padding: "2px 8px", borderRadius: "6px" }}>
                    {rf.registrationId}
                  </code>
                  <span style={{ fontSize: "11px", fontWeight: 800, padding: "2px 8px", borderRadius: "999px", textTransform: "uppercase", background: rf.status === "refunded" ? "#dcfce7" : "#fef3c7", color: rf.status === "refunded" ? "#15803d" : "#b45309" }}>
                    {rf.status}
                  </span>
                </div>
                <div style={{ fontSize: "12.5px", color: "#475569", marginTop: "4px" }}>
                  Leader: <strong>{rf.leaderName}</strong> ({rf.leaderEmail}) • {rf.collegeName}
                </div>
                <div style={{ fontSize: "12.5px", color: "#64748b", marginTop: "3px" }}>
                  Reason: <strong>{rf.reason}</strong> • UPI ID: <strong style={{ color: "#0f172a" }}>{rf.upiId}</strong>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: rf.status === "refunded" ? "#15803d" : "#0f172a" }}>
                  ₹{rf.amount}
                </div>
                <span style={{ fontSize: "11.5px", fontWeight: 800, color: accentHex }}>
                  {rf.status === "refunded" ? `Ref: ${rf.referenceId || "Paid"} →` : "Click to Process Refund →"}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
      <AdminPagination
        currentPage={page}
        totalItems={listToRender.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        accentGrad={accentGrad}
        accentHex={accentHex}
      />

      {/* Centered Blurred Modal to Initiate Direct Admin Refund */}
      {showInitiateModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowInitiateModal(false);
              setInitiateTeamId("");
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <form
            onSubmit={handleInitiateRefund}
            className="modal-animate-in"
            style={{ width: "100%", maxWidth: "480px", background: "#ffffff", borderRadius: "22px", padding: "26px", display: "flex", flexDirection: "column", gap: "14px", boxShadow: "0 24px 60px rgba(15,23,42,0.28)" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                Initiate Refund Request
              </h4>
              <button type="button" onClick={() => { setShowInitiateModal(false); setInitiateTeamId(""); }} style={{ background: "#f1f5f9", border: "none", borderRadius: "8px", padding: "6px 10px", fontWeight: 800, cursor: "pointer" }}>
                ✕
              </button>
            </div>
            <div>
              <label style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", display: "block", marginBottom: "5px" }}>
                Student / Recipient UPI ID *
              </label>
              <input type="text" required placeholder="e.g. name@okaxis" value={initiateUpi} onChange={(e) => setInitiateUpi(e.target.value)} className="admin-studio-input" />
            </div>
            <div>
              <label style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", display: "block", marginBottom: "5px" }}>
                Reason *
              </label>
              <input type="text" required value={initiateReason} onChange={(e) => setInitiateReason(e.target.value)} className="admin-studio-input" />
            </div>
            <div>
              <label style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", display: "block", marginBottom: "5px" }}>
                Notes (Optional)
              </label>
              <textarea rows={2} value={initiateNotes} onChange={(e) => setInitiateNotes(e.target.value)} className="admin-studio-input" style={{ minHeight: "66px", paddingTop: "8px" }} />
            </div>
            <button type="submit" disabled={processing} style={{ padding: "12px", borderRadius: "10px", border: "none", background: accentGrad, color: "#ffffff", fontWeight: 800, cursor: "pointer" }}>
              {processing ? "Creating..." : "Continue to Refund Payment →"}
            </button>
          </form>
        </div>
      )}

      {/* Centered Blurred Modal: Process & Complete Refund Payment */}
      {selectedRefund && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedRefund(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            overflowY: "auto",
          }}
        >
          <div className="modal-animate-in" style={{ width: "100%", maxWidth: "560px", background: "#ffffff", borderRadius: "24px", overflow: "hidden", boxShadow: "0 28px 70px rgba(15,23,42,0.32)" }}>
            <div style={{ padding: "22px 24px", background: accentGrad, color: "#ffffff", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ fontSize: "10.5px", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.85 }}>
                  Refund Payment Details • {selectedRefund.id}
                </div>
                <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, margin: "4px 0 0" }}>
                  {selectedRefund.teamName}
                </h4>
              </div>
              <button type="button" onClick={() => setSelectedRefund(null)} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "#ffffff", borderRadius: "8px", padding: "6px 12px", fontWeight: 800, cursor: "pointer" }}>
                ✕ Close
              </button>
            </div>

            <div style={{ padding: "22px 24px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px", fontSize: "13px" }}>
                <div style={{ padding: "12px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: "10.5px", color: "#64748b", fontWeight: 700, display: "block" }}>Recipient UPI ID</span>
                  <strong style={{ fontFamily: "monospace", fontSize: "14px", color: "#0f172a" }}>{selectedRefund.upiId}</strong>
                </div>
                <div style={{ padding: "12px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: "10.5px", color: "#64748b", fontWeight: 700, display: "block" }}>Original Payment ID</span>
                  <strong style={{ fontFamily: "monospace", fontSize: "13px", color: "#0f172a" }}>{selectedRefund.originalPaymentId || "N/A"}</strong>
                </div>
                <div style={{ padding: "12px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: "10.5px", color: "#64748b", fontWeight: 700, display: "block" }}>Reason</span>
                  <strong style={{ fontSize: "13px", color: "#0f172a" }}>{selectedRefund.reason}</strong>
                </div>
                <div style={{ padding: "12px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: "10.5px", color: "#64748b", fontWeight: 700, display: "block" }}>Leader Contact</span>
                  <strong style={{ fontSize: "13px", color: "#0f172a" }}>{selectedRefund.mobile || selectedRefund.leaderEmail}</strong>
                </div>
              </div>

              {selectedRefund.status === "refunded" ? (
                <div style={{ padding: "16px", borderRadius: "12px", background: "#f0fdf4", border: "1.5px solid #86efac", color: "#15803d", fontSize: "13.5px", fontWeight: 700 }}>
                  ✓ Refund of ₹{selectedRefund.amount} completed via {selectedRefund.paymentMethod} — Reference / UTR: <code>{selectedRefund.referenceId}</code>.
                  {selectedRefund.processedAt && (
                    <div style={{ fontSize: "12px", marginTop: "4px", opacity: 0.85 }}>
                      Processed on {new Date(selectedRefund.processedAt).toLocaleString("en-IN")}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleCompleteRefund} style={{ display: "flex", flexDirection: "column", gap: "12px", borderTop: "1px solid #e2e8f0", paddingTop: "14px" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", display: "block", marginBottom: "5px" }}>
                        Payment Method *
                      </label>
                      <CustomSelect options={PAYMENT_METHODS} value={paymentMethod} onChange={setPaymentMethod} />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", display: "block", marginBottom: "5px" }}>
                        Refund Amount (₹) *
                      </label>
                      <input type="number" required min={1} value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} className="admin-studio-input" />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", display: "block", marginBottom: "5px" }}>
                      Transaction / UTR Reference ID *
                    </label>
                    <input type="text" required placeholder="e.g. UTR42983742983 / rfnd_..." value={referenceId} onChange={(e) => setReferenceId(e.target.value)} className="admin-studio-input" />
                  </div>
                  <button
                    type="submit"
                    disabled={processing}
                    style={{ padding: "13px", borderRadius: "11px", border: "none", background: "#059669", color: "#ffffff", fontSize: "14px", fontWeight: 800, cursor: processing ? "not-allowed" : "pointer" }}
                  >
                    {processing ? "Completing & Emailing Team..." : "Mark Refund Completed & Email All Team Members →"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
