"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminReviewsManager from "@/components/AdminReviewsManager";

export default function AdminReviewsPage() {
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setAuthorized(sessionStorage.getItem("ugham_admin_auth") === "true");
    }
  }, []);

  if (!authorized) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "140px 20px 60px" }}>
        <div style={{ maxWidth: "440px", width: "100%", padding: "36px", borderRadius: "24px", background: "#ffffff", border: "1.5px solid #e2e8f0", textAlign: "center" }}>
          <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, marginBottom: "10px" }}>
            Admin Authorization Required
          </h1>
          <p style={{ fontSize: "14px", color: "#64748b", marginBottom: "20px" }}>
            Please unlock MyAdmin Desk first to view community reviews and student contact details.
          </p>
          <Link href="/myadmin" className="btn-primary" style={{ textDecoration: "none", display: "inline-flex", padding: "12px 24px" }}>
            Go to MyAdmin Gate →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ paddingTop: "140px", minHeight: "100vh", background: "#f8fafc", paddingBottom: "80px" }}>
      <div className="container" style={{ maxWidth: "1240px", padding: "0 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "24px" }}>
          <div>
            <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "28px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
              Reviews Management Console
            </h1>
            <p style={{ fontSize: "14px", color: "#64748b", margin: "4px 0 0" }}>
              Monitor total 1–5 star ratings, star distributions, student contact numbers for calls, and export review reports.
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link href="/myadmin/feedback" className="admin-studio-btn sm" style={{ textDecoration: "none" }}>
              Feedback Management →
            </Link>
            <Link href="/myadmin" className="admin-studio-btn sm primary" style={{ textDecoration: "none" }}>
              ← Back to MyAdmin Console
            </Link>
          </div>
        </div>

        <AdminReviewsManager />
      </div>
    </div>
  );
}
