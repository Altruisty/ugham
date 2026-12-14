"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import CustomSelect from "@/components/CustomSelect";
import type { EventEditionRecord } from "@/lib/editions";
import type { StudentReviewRecord, ReviewsSummary } from "@/lib/reviews";

const LOGO_GRADIENT = "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)";

const RATING_LABELS: Record<number, string> = {
  1: "Needs Improvement",
  2: "Fair Experience",
  3: "Good",
  4: "Very Good",
  5: "Exceptional Experience",
};

export default function CommunityReviewsPage() {
  const [reviews, setReviews] = useState<StudentReviewRecord[]>([]);
  const [summary, setSummary] = useState<ReviewsSummary>({
    totalReviews: 0,
    averageRating: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [editions, setEditions] = useState<EventEditionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [eventSlug, setEventSlug] = useState("hackpick");
  const [rating, setRating] = useState<number>(5);
  const [headline, setHeadline] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");

  const fetchReviews = async () => {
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
    try {
      const saved = sessionStorage.getItem("ugham_portal_user");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.name) setUserName(parsed.name);
        if (parsed.email) setUserEmail(parsed.email);
        if (parsed.mobile) setPhone(parsed.mobile);
        if (parsed.college) setCollegeName(parsed.college);
      }
    } catch {
      // ignore
    }

    fetchReviews();
    fetch("/api/events/editions")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.editions)) setEditions(d.editions);
      })
      .catch(() => {});
  }, []);

  const eventOptions = [
    ...(editions.length > 0
      ? editions.map((ed) => ({ value: ed.slug, label: ed.title }))
      : [
          { value: "hackpick", label: "HackPick Chennai Edition" },
          { value: "shepitch_chennai", label: "ShePitch Chennai Edition 2" },
          { value: "shepitch_coimbatore", label: "ShePitch Coimbatore Edition" },
        ]),
    { value: "community", label: "General UGHAM Community" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim() || !userEmail.trim() || !comment.trim()) return;
    setSubmitting(true);
    setNotice("");
    const evTitle = eventOptions.find((o) => o.value === eventSlug)?.label || eventSlug;
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userName: userName.trim(),
          userEmail: userEmail.trim(),
          phone: phone.trim(),
          collegeName: collegeName.trim(),
          eventSlug,
          eventName: evTitle,
          rating,
          headline: headline.trim(),
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to post review");
      if (data.review) setReviews((prev) => [data.review, ...prev]);
      if (data.summary) setSummary(data.summary);
      setHeadline("");
      setComment("");
      setRating(5);
      setNotice("Thank you! Your review has been published to the UGHAM Community.");
    } catch (err: any) {
      setNotice(err.message || "Error posting review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      style={{
        padding: "140px 0 110px",
        background: "radial-gradient(circle at 50% 0%, rgba(192,38,211,0.08) 0%, #f8fafc 45%, #ffffff 100%)",
        minHeight: "100vh",
      }}
    >
      <div className="container" style={{ maxWidth: "1080px", padding: "0 18px" }}>
        {/* Navigation */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "24px" }}>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link
              href="/events-hub"
              style={{
                padding: "9px 15px",
                borderRadius: "10px",
                background: "#ffffff",
                border: "1.5px solid #e2e8f0",
                color: "#334155",
                fontSize: "13px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              ← Events Hub
            </Link>
            <Link
              href="/portal"
              style={{
                padding: "9px 15px",
                borderRadius: "10px",
                background: "#ffffff",
                border: "1.5px solid #e2e8f0",
                color: "#334155",
                fontSize: "13px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Student Portal
            </Link>
          </div>
          <Link
            href="/feedback"
            style={{
              padding: "9px 16px",
              borderRadius: "10px",
              background: "#ffffff",
              border: "1.5px solid rgba(124, 58, 237, 0.3)",
              color: "#7C3AED",
              fontSize: "13px",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Fill Detailed 10-Point Feedback →
          </Link>
        </div>

        {/* Hero Community Rating Overview */}
        <div
          style={{
            background: "linear-gradient(135deg, #1d0f3a 0%, #3b0764 55%, #831843 100%)",
            borderRadius: "28px",
            padding: "clamp(24px, 4vw, 40px)",
            color: "#ffffff",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "28px",
            alignItems: "center",
            marginBottom: "34px",
            boxShadow: "0 24px 60px rgba(88, 28, 135, 0.25)",
          }}
        >
          <div>
            <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.9px", textTransform: "uppercase", color: "#f9a8d4" }}>
              COMMUNITY SECTION • VERIFIED STUDENT VOICES
            </span>
            <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(28px, 4vw, 38px)", fontWeight: 900, margin: "8px 0 10px", lineHeight: 1.15 }}>
              UGHAM Community Reviews
            </h1>
            <p style={{ margin: 0, fontSize: "14.5px", color: "#e9d5ff", lineHeight: 1.65 }}>
              Rate your competition, workshop, mentorship, or hackathon experience from 1 to 5 stars and inspire fellow student builders across India.
            </p>
          </div>

          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap", background: "rgba(255,255,255,0.08)", borderRadius: "20px", padding: "22px", border: "1px solid rgba(255,255,255,0.16)" }}>
            <div style={{ textAlign: "center", minWidth: "110px" }}>
              <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "48px", fontWeight: 900, lineHeight: 1, color: "#fde047" }}>
                {summary.totalReviews > 0 ? summary.averageRating.toFixed(1) : "5.0"}
              </div>
              <div style={{ display: "flex", justifyContent: "center", gap: "3px", marginTop: "6px", color: "#fde047" }}>
                {[1, 2, 3, 4, 5].map((st) => (
                  <svg key={st} width="15" height="15" viewBox="0 0 24 24" fill={st <= Math.round(summary.averageRating || 5) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                  </svg>
                ))}
              </div>
              <div style={{ fontSize: "12px", color: "#e9d5ff", marginTop: "6px", fontWeight: 700 }}>
                {summary.totalReviews} {summary.totalReviews === 1 ? "Review" : "Reviews"}
              </div>
            </div>

            <div style={{ flex: 1, minWidth: "170px", display: "flex", flexDirection: "column", gap: "6px" }}>
              {([5, 4, 3, 2, 1] as const).map((star) => {
                const cnt = summary.distribution[star] || 0;
                const pct = summary.totalReviews > 0 ? Math.round((cnt / summary.totalReviews) * 100) : 0;
                return (
                  <div key={star} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}>
                    <span style={{ width: "26px", fontWeight: 700 }}>{star}★</span>
                    <div style={{ flex: 1, height: "7px", borderRadius: "999px", background: "rgba(255,255,255,0.16)", overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: "#fde047", borderRadius: "999px" }} />
                    </div>
                    <span style={{ width: "26px", textAlign: "right", color: "#e9d5ff" }}>{cnt}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Form + Live Reviews Feed */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: "26px", alignItems: "start" }}>
          <form
            onSubmit={handleSubmit}
            style={{
              background: "#ffffff",
              borderRadius: "24px",
              border: "1.5px solid #e2e8f0",
              padding: "26px",
              boxShadow: "0 12px 32px rgba(15, 23, 42, 0.04)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "21px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
              Share Your 1–5 Star Review
            </h2>

            {notice && (
              <div style={{ padding: "12px 14px", borderRadius: "10px", background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", fontSize: "13px", fontWeight: 700 }}>
                {notice}
              </div>
            )}

            <div>
              <label className="admin-studio-label">Select Star Rating ({rating} / 5 — {RATING_LABELS[rating]}) *</label>
              <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "12px",
                      border: star <= rating ? "2px solid #f59e0b" : "1.5px solid #cbd5e1",
                      background: star <= rating ? "rgba(245, 158, 11, 0.14)" : "#ffffff",
                      color: star <= rating ? "#d97706" : "#94a3b8",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    aria-label={`${star} stars`}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill={star <= rating ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-studio-grid-2">
              <div>
                <label className="admin-studio-label">Your Name *</label>
                <input type="text" required className="admin-studio-input" placeholder="Full name" value={userName} onChange={(e) => setUserName(e.target.value)} />
              </div>
              <div>
                <label className="admin-studio-label">Email Address *</label>
                <input type="email" required className="admin-studio-input" placeholder="you@example.com" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} />
              </div>
            </div>

            <div className="admin-studio-grid-2">
              <div>
                <label className="admin-studio-label">Phone Number (For Support Callbacks)</label>
                <input type="tel" className="admin-studio-input" placeholder="10-digit mobile" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div>
                <label className="admin-studio-label">College / Institution</label>
                <input type="text" className="admin-studio-input" placeholder="College name" value={collegeName} onChange={(e) => setCollegeName(e.target.value)} />
              </div>
            </div>

            <div>
              <label className="admin-studio-label">Event / Programme *</label>
              <CustomSelect compact options={eventOptions} value={eventSlug} onChange={setEventSlug} />
            </div>

            <div>
              <label className="admin-studio-label">Short Headline</label>
              <input type="text" className="admin-studio-input" placeholder="e.g. Incredible mentorship and smooth execution!" value={headline} onChange={(e) => setHeadline(e.target.value)} />
            </div>

            <div>
              <label className="admin-studio-label">Your Review Comment *</label>
              <textarea
                rows={4}
                required
                className="admin-studio-textarea"
                placeholder="Tell future participants about your experience..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary"
              style={{ width: "100%", justifyContent: "center", padding: "15px", background: LOGO_GRADIENT, borderRadius: "12px", fontWeight: 700 }}
            >
              {submitting ? "Posting Review..." : "Publish Community Review →"}
            </button>
          </form>

          {/* Feed */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "21px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
              Recent Community Reviews ({reviews.length})
            </h2>

            {loading ? (
              <div style={{ padding: "40px", textAlign: "center", background: "#ffffff", borderRadius: "20px", border: "1px solid #e2e8f0", color: "#64748b" }}>
                Loading community reviews...
              </div>
            ) : reviews.length === 0 ? (
              <div style={{ padding: "44px 24px", textAlign: "center", background: "#ffffff", borderRadius: "20px", border: "1.5px dashed #cbd5e1", color: "#64748b" }}>
                No community reviews yet — be the first student to rate your UGHAM experience!
              </div>
            ) : (
              reviews.map((rev) => (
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
                    boxShadow: "0 6px 20px rgba(15, 23, 42, 0.03)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <strong style={{ fontSize: "15.5px", color: "#0f172a" }}>{rev.userName}</strong>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>
                        {rev.collegeName || "Participant"} • <span style={{ color: "#7C3AED", fontWeight: 700 }}>{rev.eventName}</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#f59e0b", fontWeight: 800, fontSize: "13px" }}>
                      {"★".repeat(rev.rating)}
                      <span style={{ color: "#cbd5e1" }}>{"★".repeat(Math.max(0, 5 - rev.rating))}</span>
                      <span style={{ marginLeft: "4px", color: "#0f172a" }}>{rev.rating}.0</span>
                    </div>
                  </div>
                  {rev.headline && (
                    <div style={{ fontWeight: 800, fontSize: "14px", color: "#0f172a" }}>{rev.headline}</div>
                  )}
                  <p style={{ margin: 0, fontSize: "13.5px", color: "#334155", lineHeight: 1.6 }}>{rev.comment}</p>
                  <div style={{ fontSize: "11.5px", color: "#94a3b8" }}>
                    Posted {new Date(rev.createdAt).toLocaleDateString("en-IN")}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
