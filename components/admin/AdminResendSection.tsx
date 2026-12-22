"use client";

import { useEffect, useState } from "react";
import AdminPagination from "@/components/admin/AdminPagination";

interface ResendDispatchRow {
  id: string;
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  type: string;
  eventName: string;
  status: "sent" | "failed";
  messageId?: string;
  error?: string;
  timestamp: string;
}

interface AdminResendSectionProps {
  brevoSentCount?: number;
}

export default function AdminResendSection({ brevoSentCount = 0 }: AdminResendSectionProps) {
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [fromAddress, setFromAddress] = useState("");
  const [totalSent, setTotalSent] = useState(0);
  const [totalFailed, setTotalFailed] = useState(0);
  const [dispatches, setDispatches] = useState<ResendDispatchRow[]>([]);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/resend-status");
      const data = await res.json();
      if (data.success) {
        setConfigured(Boolean(data.configured));
        setFromAddress(data.fromAddress || "");
        setTotalSent(Number(data.totalSent || 0));
        setTotalFailed(Number(data.totalFailed || 0));
        setDispatches(Array.isArray(data.dispatches) ? data.dispatches : []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
  }, []);

  const paged = dispatches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div
      style={{
        background: "#ffffff",
        borderRadius: "20px",
        border: "1.5px solid #e2e8f0",
        boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
        padding: "28px 32px",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "6px" }}>
            <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Resend API Email Service (OTP &amp; Login Credentials)
            </h3>
            <span
              style={{
                background: configured ? "rgba(16, 185, 129, 0.12)" : "rgba(245, 158, 11, 0.14)",
                color: configured ? "#059669" : "#b45309",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              {configured ? "Resend API Connected" : "RESEND_API_KEY Missing"}
            </span>
          </div>
          <p style={{ color: "#64748b", fontSize: "13.5px", margin: 0 }}>
            Dedicated real-time delivery tracker for all OTP verifications, password resets, and signup credentials via Resend API.
            {fromAddress ? ` Sender: ${fromAddress}` : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchStatus()}
          className="admin-studio-btn sm"
        >
          Refresh Resend Stats
        </button>
      </div>

      {/* Real-Time Counters (Resend + Combined Brevo + Resend) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "14px" }}>
        <div style={{ padding: "16px 18px", borderRadius: "14px", background: "#f5f3ff", border: "1.5px solid #ddd6fe" }}>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#6d28d9", textTransform: "uppercase" }}>Resend Emails Sent</span>
          <div style={{ fontSize: "28px", fontWeight: 900, color: "#5b21b6", marginTop: "4px" }}>{totalSent}</div>
        </div>
        <div style={{ padding: "16px 18px", borderRadius: "14px", background: "#fef2f2", border: "1.5px solid #fecaca" }}>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#b91c1c", textTransform: "uppercase" }}>Resend Failed</span>
          <div style={{ fontSize: "28px", fontWeight: 900, color: "#dc2626", marginTop: "4px" }}>{totalFailed}</div>
        </div>
        <div style={{ padding: "16px 18px", borderRadius: "14px", background: "#eff6ff", border: "1.5px solid #bfdbfe" }}>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#1d4ed8", textTransform: "uppercase" }}>Brevo Emails Sent</span>
          <div style={{ fontSize: "28px", fontWeight: 900, color: "#1e40af", marginTop: "4px" }}>{brevoSentCount}</div>
        </div>
        <div style={{ padding: "16px 18px", borderRadius: "14px", background: "#ecfdf5", border: "1.5px solid #a7f3d0" }}>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#047857", textTransform: "uppercase" }}>Total Combined Sent</span>
          <div style={{ fontSize: "28px", fontWeight: 900, color: "#059669", marginTop: "4px" }}>{brevoSentCount + totalSent}</div>
        </div>
      </div>

      {/* Real-Time Resend Dispatch Log (5 per page) */}
      <div>
        <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", margin: "0 0 12px" }}>
          Recent Resend API Dispatches ({dispatches.length})
        </h4>
        {loading ? (
          <div style={{ padding: "24px", textAlign: "center", color: "#64748b" }}>Loading Resend dispatch log...</div>
        ) : paged.length === 0 ? (
          <div style={{ padding: "28px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "12px", border: "1.5px dashed #cbd5e1" }}>
            No OTP or login emails dispatched via Resend API yet.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: "660px", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1.5px solid #e2e8f0", color: "#64748b", fontSize: "11px", fontWeight: 800, textTransform: "uppercase" }}>
                  <th style={{ padding: "11px 14px" }}>Recipient</th>
                  <th style={{ padding: "11px 14px" }}>Subject</th>
                  <th style={{ padding: "11px 14px" }}>Type</th>
                  <th style={{ padding: "11px 14px" }}>Status</th>
                  <th style={{ padding: "11px 14px" }}>Sent At</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((row) => (
                  <tr key={row.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "11px 14px" }}>
                      <strong style={{ color: "#0f172a" }}>{row.recipientEmail}</strong>
                      {row.recipientName && (
                        <div style={{ fontSize: "11.5px", color: "#64748b" }}>{row.recipientName}</div>
                      )}
                    </td>
                    <td style={{ padding: "11px 14px", color: "#334155" }}>{row.subject}</td>
                    <td style={{ padding: "11px 14px", color: "#6d28d9", fontWeight: 700 }}>{row.type}</td>
                    <td style={{ padding: "11px 14px" }}>
                      <span
                        style={{
                          padding: "3px 9px",
                          borderRadius: "999px",
                          fontSize: "11px",
                          fontWeight: 800,
                          background: row.status === "sent" ? "#dcfce7" : "#fee2e2",
                          color: row.status === "sent" ? "#15803d" : "#dc2626",
                        }}
                      >
                        {row.status.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: "11px 14px", color: "#64748b" }}>
                      {new Date(row.timestamp).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination
          currentPage={page}
          totalItems={dispatches.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
