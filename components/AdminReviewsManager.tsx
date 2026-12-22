"use client";

import { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import AdminPagination from "@/components/admin/AdminPagination";
import type { StudentReviewRecord, ReviewsSummary } from "@/lib/reviews";

const LOGO_GRADIENT = "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)";

export default function AdminReviewsManager() {
  const [reviews, setReviews] = useState<StudentReviewRecord[]>([]);
  const [summary, setSummary] = useState<ReviewsSummary>({
    totalReviews: 0,
    averageRating: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [starFilter, setStarFilter] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reviews");
      const data = await res.json();
      if (data.success) {
        if (Array.isArray(data.reviews)) setReviews(data.reviews);
        if (data.summary) setSummary(data.summary);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleDownloadReport = () => {
    const rows = reviews.map((r) => ({
      "Review ID": r.id,
      "Student Name": r.userName,
      "Email ID": r.userEmail,
      "Contact Number": r.phone || "-",
      "College Name": r.collegeName || "-",
      "Event / Programme": r.eventName,
      "Star Rating": `${r.rating} / 5`,
      Headline: r.headline || "-",
      "Review Comment": r.comment,
      "Submitted Date": new Date(r.createdAt).toLocaleString("en-IN"),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Reviews_Report");
    XLSX.writeFile(wb, `UGHAM_Reviews_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredReviews = reviews.filter((r) => {
    if (starFilter > 0 && Math.round(r.rating) !== starFilter) return false;
    if (!q) return true;
    return (
      r.userName.toLowerCase().includes(q) ||
      r.userEmail.toLowerCase().includes(q) ||
      (r.phone || "").toLowerCase().includes(q) ||
      (r.collegeName || "").toLowerCase().includes(q) ||
      (r.eventName || "").toLowerCase().includes(q) ||
      r.comment.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Top 5-Star Rating Summary Card */}
      <div
        style={{
          background: "linear-gradient(135deg, #1d0f3a 0%, #3b0764 60%, #831843 100%)",
          borderRadius: "24px",
          padding: "26px 28px",
          color: "#ffffff",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
          gap: "24px",
          alignItems: "center",
        }}
      >
        <div>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#f9a8d4", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            OVERALL STUDENT RATING
          </span>
          <div style={{ display: "flex", alignItems: "baseline", gap: "10px", marginTop: "6px" }}>
            <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "46px", fontWeight: 900, color: "#fde047", lineHeight: 1 }}>
              {summary.totalReviews > 0 ? summary.averageRating.toFixed(1) : "0.0"}
            </span>
            <span style={{ fontSize: "16px", color: "#e9d5ff", fontWeight: 700 }}>/ 5 Stars</span>
          </div>
          <div style={{ display: "flex", gap: "4px", marginTop: "8px", color: "#fde047" }}>
            {[1, 2, 3, 4, 5].map((st) => (
              <svg key={st} width="18" height="18" viewBox="0 0 24 24" fill={st <= Math.round(summary.averageRating) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
              </svg>
            ))}
          </div>
          <div style={{ fontSize: "13px", color: "#e9d5ff", marginTop: "8px", fontWeight: 700 }}>
            Total Reviews Received: {summary.totalReviews}
          </div>
        </div>

        {/* 1 to 5 Star Counts Breakdown */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", background: "rgba(255,255,255,0.08)", padding: "18px", borderRadius: "18px" }}>
          {([5, 4, 3, 2, 1] as const).map((star) => {
            const cnt = summary.distribution[star] || 0;
            const pct = summary.totalReviews > 0 ? Math.round((cnt / summary.totalReviews) * 100) : 0;
            return (
              <div key={star} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12.5px" }}>
                <span style={{ width: "44px", fontWeight: 800, color: "#fde047" }}>{star} Star</span>
                <div style={{ flex: 1, height: "8px", borderRadius: "999px", background: "rgba(255,255,255,0.16)", overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: "#fde047", borderRadius: "999px" }} />
                </div>
                <span style={{ width: "48px", textAlign: "right", fontWeight: 800 }}>{cnt} ({pct}%)</span>
              </div>
            );
          })}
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
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {([0, 5, 4, 3, 2, 1] as const).map((star) => {
            const active = starFilter === star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => setStarFilter(star)}
                className="admin-studio-btn sm"
                style={active ? { background: LOGO_GRADIENT, borderColor: "transparent", color: "#ffffff" } : undefined}
              >
                {star === 0 ? `All (${reviews.length})` : `${star}★ (${summary.distribution[star] || 0})`}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="text"
            className="admin-studio-input"
            placeholder="Search reviewer, phone, college..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: "240px" }}
          />
          <button
            type="button"
            onClick={handleDownloadReport}
            disabled={reviews.length === 0}
            className="admin-studio-btn sm"
            style={{ borderColor: "rgba(16,185,129,0.4)", color: "#059669", background: "#ecfdf5" }}
          >
            Download Reviews Report (.xlsx)
          </button>
        </div>
      </div>

      {/* Individual Reviews + Contact Cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {loading ? (
          <div style={{ padding: "40px", textAlign: "center", background: "#ffffff", borderRadius: "20px", border: "1.5px solid #e2e8f0", color: "#64748b" }}>
            Loading community reviews...
          </div>
        ) : filteredReviews.length === 0 ? (
          <div style={{ padding: "44px 20px", textAlign: "center", background: "#ffffff", borderRadius: "20px", border: "1.5px dashed #cbd5e1", color: "#64748b" }}>
            No reviews found for this filter.
          </div>
        ) : (
          filteredReviews.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((rev) => (
            <div
              key={rev.id}
              style={{
                background: "#ffffff",
                borderRadius: "20px",
                border: "1.5px solid #e2e8f0",
                padding: "20px 22px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "16px", color: "#0f172a" }}>{rev.userName}</strong>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", background: "#f5f3ff", padding: "3px 8px", borderRadius: "999px" }}>
                      {rev.eventName}
                    </span>
                  </div>
                  <div style={{ fontSize: "12.5px", color: "#64748b", marginTop: "3px" }}>
                    {rev.collegeName || "Student Participant"} • {rev.userEmail}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  {rev.phone && (
                    <a
                      href={`tel:${rev.phone}`}
                      className="admin-studio-btn sm"
                      style={{ textDecoration: "none", color: "#2563EB", borderColor: "rgba(37,99,235,0.3)", background: "#eff6ff" }}
                    >
                      📞 Call {rev.phone}
                    </a>
                  )}
                  <span style={{ fontSize: "13px", fontWeight: 900, color: "#d97706", background: "#fffbeb", border: "1px solid #fde68a", padding: "5px 11px", borderRadius: "999px" }}>
                    {"★".repeat(rev.rating)}{"☆".repeat(Math.max(0, 5 - rev.rating))} ({rev.rating}/5)
                  </span>
                </div>
              </div>

              {rev.headline && <div style={{ fontWeight: 800, fontSize: "14px", color: "#0f172a" }}>{rev.headline}</div>}
              <p style={{ margin: 0, fontSize: "13.5px", color: "#334155", lineHeight: 1.6 }}>{rev.comment}</p>
              <div style={{ fontSize: "11.5px", color: "#94a3b8" }}>
                Review ID: {rev.id} • Submitted {new Date(rev.createdAt).toLocaleString("en-IN")}
              </div>
            </div>
          ))
        )}
        <AdminPagination
          currentPage={page}
          totalItems={filteredReviews.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
