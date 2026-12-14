"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import CustomSelect from "@/components/CustomSelect";
import type { EventEditionRecord } from "@/lib/editions";

const LOGO_GRADIENT = "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)";

const FUTURE_EVENT_OPTIONS = [
  "Hackathons",
  "Workshops",
  "Seminars",
  "Webinars",
  "Competitions",
  "Conferences",
  "Networking Events",
  "Other",
];

const ACTIVITY_TYPE_OPTIONS = [
  { value: "Event", label: "Event / Competition" },
  { value: "Programme", label: "Programme" },
  { value: "Course", label: "Course" },
  { value: "Training", label: "Training" },
];

export default function FeedbackPage() {
  const [editions, setEditions] = useState<EventEditionRecord[]>([]);
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [activityType, setActivityType] = useState("Event");
  const [attendedName, setAttendedName] = useState("hackpick");
  const [customAttended, setCustomAttended] = useState("");

  // Structured Questionnaire State
  const [q1Opinion, setQ1Opinion] = useState<"Yes I like it" | "No" | "">("");
  const [q1Reason, setQ1Reason] = useState("");
  const [q2FutureEvents, setQ2FutureEvents] = useState<string[]>([]);
  const [q2Other, setQ2Other] = useState("");
  const [q3Explore, setQ3Explore] = useState<"Yes" | "No" | "">("");
  const [q3Reason, setQ3Reason] = useState("");
  const [q4Recommend, setQ4Recommend] = useState<"Definitely Yes" | "No" | "">("");
  const [q4Reason, setQ4Reason] = useState("");
  const [q5SkillDev, setQ5SkillDev] = useState<"Yes" | "No" | "">("");
  const [q5Reason, setQ5Reason] = useState("");
  const [q6Expectations, setQ6Expectations] = useState("");
  const [q7AppFeatures, setQ7AppFeatures] = useState("");
  const [q8Ideas, setQ8Ideas] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedRecordId, setSubmittedRecordId] = useState<string | null>(null);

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

    fetch("/api/events/editions")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.editions)) {
          setEditions(d.editions);
        }
      })
      .catch(() => {});
  }, []);

  const programmeOptions = [
    ...(editions.length > 0
      ? editions.map((ed) => ({ value: ed.slug, label: ed.title }))
      : [
          { value: "hackpick", label: "HackPick Chennai Edition" },
          { value: "shepitch_chennai", label: "ShePitch Chennai Edition 2" },
          { value: "shepitch_coimbatore", label: "ShePitch Coimbatore Edition" },
        ]),
    { value: "workshop_series", label: "UGHAM Technical Workshop Series" },
    { value: "startup_bootcamp", label: "UGHAM Startup & Product Training" },
    { value: "__custom__", label: "Other Event / Programme / Course" },
  ];

  const toggleFutureEventType = (val: string) => {
    setQ2FutureEvents((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!userName.trim() || !userEmail.trim() || !phone.trim()) {
      setErrorMsg("Please fill in your full name, email address, and contact phone number.");
      return;
    }
    if (!q1Opinion || !q3Explore || !q4Recommend || !q5SkillDev) {
      setErrorMsg("Please answer all multiple-choice questions before submitting.");
      return;
    }

    const selectedProgLabel =
      attendedName === "__custom__"
        ? customAttended.trim() || "Custom Programme"
        : programmeOptions.find((o) => o.value === attendedName)?.label || attendedName;

    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userName: userName.trim(),
          userEmail: userEmail.trim(),
          phone: phone.trim(),
          collegeName: collegeName.trim(),
          activityType,
          eventSlug: attendedName === "__custom__" ? "custom" : attendedName,
          eventName: selectedProgLabel,
          category: `${activityType} Feedback`,
          comment: q6Expectations.trim() || q8Ideas.trim() || `Overall opinion: ${q1Opinion}`,
          answers: {
            q1_opinion: q1Opinion,
            q1_reason: q1Opinion === "No" ? q1Reason.trim() : "",
            q2_futureEvents: q2FutureEvents,
            q2_other: q2FutureEvents.includes("Other") ? q2Other.trim() : "",
            q3_exploreOpportunities: q3Explore,
            q3_reason: q3Explore === "No" ? q3Reason.trim() : "",
            q4_recommend: q4Recommend,
            q4_reason: q4Recommend === "No" ? q4Reason.trim() : "",
            q5_skillDevelopment: q5SkillDev,
            q5_reason: q5SkillDev === "No" ? q5Reason.trim() : "",
            q6_expectations: q6Expectations.trim(),
            q7_appFeatures: q7AppFeatures.trim(),
            q8_ideas: q8Ideas.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to submit feedback.");
      }
      setSubmittedRecordId(data.entry?.id || "SUBMITTED");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      setErrorMsg(err.message || "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderMcqButton = (selected: boolean, label: string, onClick: () => void) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "10px",
        padding: "11px 18px",
        borderRadius: "12px",
        border: selected ? "2px solid #7C3AED" : "1.5px solid #cbd5e1",
        background: selected ? "rgba(124, 58, 237, 0.08)" : "#ffffff",
        color: selected ? "#4c1d95" : "#334155",
        fontSize: "13.5px",
        fontWeight: selected ? 700 : 600,
        cursor: "pointer",
        transition: "all 0.16s ease",
      }}
    >
      <span
        style={{
          width: "18px",
          height: "18px",
          borderRadius: "50%",
          border: selected ? "5px solid #7C3AED" : "2px solid #94a3b8",
          background: "#ffffff",
          flexShrink: 0,
        }}
      />
      <span>{label}</span>
    </button>
  );

  return (
    <section
      style={{
        padding: "140px 0 110px",
        background: "radial-gradient(circle at 50% 0%, rgba(124,58,237,0.08) 0%, #f8fafc 45%, #ffffff 100%)",
        minHeight: "100vh",
      }}
    >
      <div className="container" style={{ maxWidth: "880px", padding: "0 18px" }}>
        {/* Header Navigation Links */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "24px" }}>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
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
              ← Student Portal
            </Link>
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
              Events Hub
            </Link>
          </div>
          <Link
            href="/reviews"
            style={{
              padding: "9px 16px",
              borderRadius: "10px",
              background: LOGO_GRADIENT,
              color: "#ffffff",
              fontSize: "13px",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Visit Community Reviews →
          </Link>
        </div>

        <div className="text-center" style={{ marginBottom: "32px" }}>
          <span className="section-label">PARTICIPANT VOICE &amp; INSIGHTS</span>
          <h1 className="section-title" style={{ marginBottom: "10px" }}>
            STUDENT FEEDBACK PORTAL
          </h1>
          <p style={{ color: "var(--muted)", margin: "0 auto", fontSize: "15.5px", maxWidth: "620px", lineHeight: 1.65 }}>
            Select the event, programme, course, or training you attended and share detailed feedback to help UGHAM design stronger student experiences.
          </p>
        </div>

        {submittedRecordId ? (
          <div
            style={{
              background: "#ffffff",
              borderRadius: "28px",
              border: "1.5px solid #a7f3d0",
              padding: "44px 30px",
              textAlign: "center",
              boxShadow: "0 20px 50px rgba(16, 185, 129, 0.1)",
            }}
          >
            <div
              style={{
                width: "68px",
                height: "68px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 18px",
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <span style={{ fontSize: "12px", fontWeight: 800, color: "#059669", background: "#ecfdf5", padding: "5px 14px", borderRadius: "999px" }}>
              FEEDBACK REFERENCE: {submittedRecordId}
            </span>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "28px", fontWeight: 900, color: "#0f172a", margin: "14px 0 8px" }}>
              Thank You for Your Feedback!
            </h2>
            <p style={{ color: "#475569", fontSize: "15px", maxWidth: "520px", margin: "0 auto 26px", lineHeight: 1.65 }}>
              Your responses have been recorded cleanly and shared with the UGHAM Administration team. Would you also like to post a public 5-star review for the community?
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
              <Link href="/reviews" className="btn-primary" style={{ padding: "14px 26px", textDecoration: "none" }}>
                Rate Us on Community Reviews →
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmittedRecordId(null);
                  setQ1Opinion("");
                  setQ1Reason("");
                  setQ2FutureEvents([]);
                  setQ2Other("");
                  setQ3Explore("");
                  setQ3Reason("");
                  setQ4Recommend("");
                  setQ4Reason("");
                  setQ5SkillDev("");
                  setQ5Reason("");
                  setQ6Expectations("");
                  setQ7AppFeatures("");
                  setQ8Ideas("");
                }}
                className="btn-outline"
                style={{ padding: "14px 22px" }}
              >
                Submit Another Response
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            style={{
              background: "#ffffff",
              borderRadius: "28px",
              border: "1.5px solid #e2e8f0",
              padding: "clamp(22px, 4vw, 38px)",
              boxShadow: "0 20px 50px rgba(15, 23, 42, 0.05)",
              display: "flex",
              flexDirection: "column",
              gap: "24px",
            }}
          >
            {errorMsg && (
              <div style={{ padding: "14px 16px", borderRadius: "12px", background: "#fef2f2", border: "1.5px solid #fecaca", color: "#dc2626", fontSize: "13.5px", fontWeight: 700 }}>
                {errorMsg}
              </div>
            )}

            {/* Section A: Student Contact & Attended Activity */}
            <div style={{ padding: "20px", borderRadius: "18px", background: "#f8fafc", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  Student Contact &amp; Programme Details
                </span>
                <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "19px", fontWeight: 900, margin: "4px 0 0", color: "#0f172a" }}>
                  Participant Information &amp; Attended Session
                </h2>
              </div>

              <div className="admin-studio-grid-2">
                <div>
                  <label className="admin-studio-label">Full Name *</label>
                  <input type="text" required className="admin-studio-input" placeholder="Your full name" value={userName} onChange={(e) => setUserName(e.target.value)} />
                </div>
                <div>
                  <label className="admin-studio-label">Email Address *</label>
                  <input type="email" required className="admin-studio-input" placeholder="you@college.edu" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} />
                </div>
                <div>
                  <label className="admin-studio-label">Contact Phone Number *</label>
                  <input type="tel" required className="admin-studio-input" placeholder="10-digit mobile number" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div>
                  <label className="admin-studio-label">College / Institution</label>
                  <input type="text" className="admin-studio-input" placeholder="Your college or university" value={collegeName} onChange={(e) => setCollegeName(e.target.value)} />
                </div>
                <div>
                  <label className="admin-studio-label">Activity Category *</label>
                  <CustomSelect compact options={ACTIVITY_TYPE_OPTIONS} value={activityType} onChange={setActivityType} />
                </div>
                <div>
                  <label className="admin-studio-label">Event / Programme / Course Attended *</label>
                  <CustomSelect compact options={programmeOptions} value={attendedName} onChange={setAttendedName} />
                </div>
              </div>

              {attendedName === "__custom__" && (
                <div>
                  <label className="admin-studio-label">Specify Event / Course / Training Title *</label>
                  <input type="text" required className="admin-studio-input" placeholder="Enter event, course, or training name" value={customAttended} onChange={(e) => setCustomAttended(e.target.value)} />
                </div>
              )}
            </div>

            {/* Question 1 */}
            <div style={{ padding: "20px", borderRadius: "18px", background: "#ffffff", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "12px" }}>
              <strong style={{ fontSize: "15.5px", color: "#0f172a" }}>
                1. What is your overall opinion of UGHAM as an initiative? *
              </strong>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {(["Yes I like it", "No"] as const).map((opt) =>
                  renderMcqButton(q1Opinion === opt, opt, () => setQ1Opinion(opt))
                )}
              </div>
              {q1Opinion === "No" && (
                <div style={{ marginTop: "6px" }}>
                  <label className="admin-studio-label">Please provide your reason? *</label>
                  <textarea
                    rows={3}
                    required
                    className="admin-studio-textarea"
                    placeholder="Please provide your reason..."
                    value={q1Reason}
                    onChange={(e) => setQ1Reason(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Question 2 */}
            <div style={{ padding: "20px", borderRadius: "18px", background: "#ffffff", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "12px" }}>
              <strong style={{ fontSize: "15.5px", color: "#0f172a" }}>
                2. What types of events would you like UGHAM to organize in the future?
              </strong>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {FUTURE_EVENT_OPTIONS.map((evType) => {
                  const chosen = q2FutureEvents.includes(evType);
                  return (
                    <button
                      key={evType}
                      type="button"
                      onClick={() => toggleFutureEventType(evType)}
                      style={{
                        padding: "9px 15px",
                        borderRadius: "10px",
                        border: chosen ? "2px solid #7C3AED" : "1.5px solid #cbd5e1",
                        background: chosen ? LOGO_GRADIENT : "#f8fafc",
                        color: chosen ? "#ffffff" : "#334155",
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {chosen ? "✓ " : ""}{evType}
                    </button>
                  );
                })}
              </div>
              {q2FutureEvents.includes("Other") && (
                <div style={{ marginTop: "6px" }}>
                  <label className="admin-studio-label">Specify Other Event Format</label>
                  <input
                    type="text"
                    className="admin-studio-input"
                    placeholder="Describe other event types you would like..."
                    value={q2Other}
                    onChange={(e) => setQ2Other(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Question 3 */}
            <div style={{ padding: "20px", borderRadius: "18px", background: "#ffffff", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "12px" }}>
              <strong style={{ fontSize: "15.5px", color: "#0f172a" }}>
                3. Do you think UGHAM provides opportunities that encourage students to explore and develop their interests? *
              </strong>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {(["Yes", "No"] as const).map((opt) =>
                  renderMcqButton(q3Explore === opt, opt, () => setQ3Explore(opt))
                )}
              </div>
              {q3Explore === "No" && (
                <div style={{ marginTop: "6px" }}>
                  <label className="admin-studio-label">Please provide your reason? *</label>
                  <textarea
                    rows={3}
                    required
                    className="admin-studio-textarea"
                    placeholder="Please provide your reason..."
                    value={q3Reason}
                    onChange={(e) => setQ3Reason(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Question 4 */}
            <div style={{ padding: "20px", borderRadius: "18px", background: "#ffffff", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "12px" }}>
              <strong style={{ fontSize: "15.5px", color: "#0f172a" }}>
                4. Would you recommend UGHAM to other students? *
              </strong>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {(["Definitely Yes", "No"] as const).map((opt) =>
                  renderMcqButton(q4Recommend === opt, opt, () => setQ4Recommend(opt))
                )}
              </div>
              {q4Recommend === "No" && (
                <div style={{ marginTop: "6px" }}>
                  <label className="admin-studio-label">What would encourage you to recommend UGHAM to others? *</label>
                  <textarea
                    rows={3}
                    required
                    className="admin-studio-textarea"
                    placeholder="What would encourage you to recommend UGHAM to others?"
                    value={q4Reason}
                    onChange={(e) => setQ4Reason(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Question 5 */}
            <div style={{ padding: "20px", borderRadius: "18px", background: "#ffffff", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "12px" }}>
              <strong style={{ fontSize: "15.5px", color: "#0f172a" }}>
                5. Do you find UGHAM useful for your skill development? *
              </strong>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {(["Yes", "No"] as const).map((opt) =>
                  renderMcqButton(q5SkillDev === opt, opt, () => setQ5SkillDev(opt))
                )}
              </div>
              {q5SkillDev === "No" && (
                <div style={{ marginTop: "6px" }}>
                  <label className="admin-studio-label">What additional skills or learning opportunities would you like UGHAM to provide? *</label>
                  <textarea
                    rows={3}
                    required
                    className="admin-studio-textarea"
                    placeholder="What additional skills or learning opportunities would you like UGHAM to provide?"
                    value={q5Reason}
                    onChange={(e) => setQ5Reason(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Question 6 */}
            <div style={{ padding: "20px", borderRadius: "18px", background: "#ffffff", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "10px" }}>
              <strong style={{ fontSize: "15.5px", color: "#0f172a" }}>
                6. What do you expect from UGHAM?
              </strong>
              <textarea
                rows={3}
                className="admin-studio-textarea"
                placeholder="Share your expectations, goals or the support you would like to receive from UGHAM."
                value={q6Expectations}
                onChange={(e) => setQ6Expectations(e.target.value)}
              />
            </div>

            {/* Question 7 */}
            <div style={{ padding: "20px", borderRadius: "18px", background: "#ffffff", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "10px" }}>
              <strong style={{ fontSize: "15.5px", color: "#0f172a" }}>
                7. Are there any additional features you would like to see in the UGHAM application?
              </strong>
              <textarea
                rows={3}
                className="admin-studio-textarea"
                placeholder="Tell us about any new features or functionalities you would like to have."
                value={q7AppFeatures}
                onChange={(e) => setQ7AppFeatures(e.target.value)}
              />
            </div>

            {/* Question 8 */}
            <div style={{ padding: "20px", borderRadius: "18px", background: "#ffffff", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "10px" }}>
              <strong style={{ fontSize: "15.5px", color: "#0f172a" }}>
                8. Do you have any new ideas or suggestions that could help improve UGHAM?
              </strong>
              <textarea
                rows={3}
                className="admin-studio-textarea"
                placeholder="Share your ideas, suggestions or innovations with us."
                value={q8Ideas}
                onChange={(e) => setQ8Ideas(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary"
              style={{
                width: "100%",
                justifyContent: "center",
                padding: "17px",
                fontSize: "15.5px",
                fontWeight: 700,
                borderRadius: "14px",
                background: LOGO_GRADIENT,
              }}
            >
              {submitting ? "Submitting Your Feedback..." : "Submit Feedback Response →"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
