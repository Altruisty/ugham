"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import EventDetailsModal, { type ModalSectionId } from "@/components/EventDetailsModal";
import type { EventEditionRecord } from "@/lib/editions";

const FALLBACK_HACKPICK: EventEditionRecord = {
  slug: "hackpick",
  series: "hackpick",
  editionNumber: 1,
  title: "HACKPICK Chennai Edition",
  badgeText: "NATIONAL LEVEL INDUSTRY PROBLEM SOLVING HACKATHON",
  tagline: "IDEATE. DESIGN. BUILD. GET HIRED.",
  description:
    "Turn industry challenges into innovative solutions. Transform your ideas into working prototypes. Get recognized and unlock career opportunities. HACKPICK Chennai Edition is a national-level industry problem-solving hackathon that challenges students and aspiring innovators to identify real-world problems, develop innovative solutions, and transform their ideas into functional working prototypes.",
  status: "active",
  pricingMode: "flat_team",
  feeAmount: 299,
  teamSizeMin: 2,
  teamSizeMax: 3,
  tracks: ["AI & ML", "Cloud Computing", "FinTech", "SAAS", "Cybersecurity", "Open Innovation"],
  domains: ["AI & ML", "Cloud Computing", "FinTech", "SAAS", "Cybersecurity", "Open Innovation"],
  whatsappLink: "https://chat.whatsapp.com/invite/ugham-hackpick-2026",
  scheduleNote: "Dec 8, 2026 – Jan 15, 2027 • Grand Finale Feb 27, 2027",
  rounds: [],
  metadata: {
    bannerImage: "/assets/img/hackpick-logo-dummy.svg",
    quickHighlights: [
      "National-Level Competition",
      "3 Rounds of Innovation",
      "Top 100 Grand Finalists",
      "Cash Prizes Worth ₹90,000",
      "Stipend-Based Internship Opportunities for Winner Teams",
      "Guarantee Project Internship for all finalists",
    ],
    prizeSummary: "₹90,000 Total Cash Prize Pool",
    calendarDate: "Feb 27, 2027",
    registrationWindow: "Dec 8, 2026 – Jan 15, 2027",
  },
  createdAt: "",
};

export default function EventsHubPage() {
  const router = useRouter();
  const [liveEditions, setLiveEditions] = useState<EventEditionRecord[]>([]);
  const [loadedEditions, setLoadedEditions] = useState(false);
  const [isStudentLoggedIn, setIsStudentLoggedIn] = useState(false);
  const [detailsModalEvent, setDetailsModalEvent] = useState<string | null>(null);
  const [detailsInitialSection, setDetailsInitialSection] = useState<ModalSectionId>("overview");
  const [arenaIdx, setArenaIdx] = useState(0);

  useEffect(() => {
    const syncAuth = () => {
      if (typeof window !== "undefined") {
        setIsStudentLoggedIn(Boolean(sessionStorage.getItem("ugham_portal_user")));
      }
    };
    syncAuth();
    window.addEventListener("ugham_auth_change", syncAuth);

    fetch("/api/events/editions")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.editions)) {
          setLiveEditions(data.editions);
        }
      })
      .catch(() => {})
      .finally(() => setLoadedEditions(true));

    return () => {
      window.removeEventListener("ugham_auth_change", syncAuth);
    };
  }, []);

  // Only show launched live/upcoming editions (draft & past stay inside Admin)
  const visibleHubEditions = useMemo(() => {
    if (!loadedEditions) return [FALLBACK_HACKPICK];
    const published = liveEditions.filter((ed) => ed.status === "active" || ed.status === "upcoming");
    // Put HackPick first, followed by launched ShePitch / any other editions
    const sorted = [...published].sort((a, b) => {
      const aIsHp = a.series === "hackpick" ? 0 : 1;
      const bIsHp = b.series === "hackpick" ? 0 : 1;
      if (aIsHp !== bIsHp) return aIsHp - bIsHp;
      return (a.editionNumber || 0) - (b.editionNumber || 0);
    });
    return sorted;
  }, [liveEditions, loadedEditions]);

  useEffect(() => {
    if (arenaIdx >= visibleHubEditions.length) {
      setArenaIdx(0);
    }
  }, [visibleHubEditions.length, arenaIdx]);

  const primaryRegisterSlug =
    visibleHubEditions.find((e) => e.status === "active" && !e.registrationClosed)?.slug || "hackpick";

  const openDetails = (slug: string, section: ModalSectionId) => {
    setDetailsInitialSection(section);
    setDetailsModalEvent(slug);
  };

  const handleChoosePrev = () => {
    if (visibleHubEditions.length <= 1) return;
    setArenaIdx((prev) => (prev - 1 + visibleHubEditions.length) % visibleHubEditions.length);
  };

  const handleChooseNext = () => {
    if (visibleHubEditions.length <= 1) return;
    setArenaIdx((prev) => (prev + 1) % visibleHubEditions.length);
  };

  const selectedArenaEdition = visibleHubEditions[arenaIdx] || visibleHubEditions[0];

  return (
    <>
      {/* ── 1. HERO BANNER ── */}
      <section
        className="split-hero"
        style={{
          paddingTop: "145px",
          paddingBottom: "80px",
          position: "relative",
          overflow: "hidden",
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
        }}
      >
        <div className="split-hero-container">
          <div className="split-hero-left">
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "6px 16px",
                borderRadius: "100px",
                background: "rgba(37, 99, 235, 0.1)",
                color: "#2563EB",
                fontSize: "12px",
                fontWeight: 800,
                letterSpacing: "1px",
                textTransform: "uppercase",
                marginBottom: "20px",
                border: "1px solid rgba(37, 99, 235, 0.22)",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="8" r="7"></circle>
                <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>
              </svg>
              <span>UGHAM FLAGSHIP ARENA 2026</span>
            </div>

            <h1 className="split-hero-title anim-el slide-right" style={{ lineHeight: "1.15" }}>
              {isStudentLoggedIn ? "Activities" : "Events"} <span className="highlight">Hub.</span>
              <br />
              Ideate. Build. <span className="highlight">Get Hired.</span>
            </h1>

            <p className="split-hero-desc anim-el slide-right del-1" style={{ fontSize: "16.5px", lineHeight: "1.75" }}>
              Turn industry challenges into innovative solutions, craft functional working prototypes, and unlock cash rewards and internship pathways.
            </p>

            <div className="split-hero-buttons anim-el slide-right del-2" style={{ marginTop: "28px" }}>
              <Link
                href={`/register?event=${encodeURIComponent(primaryRegisterSlug)}`}
                className="btn-primary"
                style={{
                  padding: "16px 34px",
                  background: "linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)",
                  textDecoration: "none",
                }}
              >
                <span>Register Now</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </Link>
              <a href="#flagship-showcase" className="btn-outline" style={{ padding: "16px 30px" }}>
                <span>Explore Competition</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </a>
            </div>
          </div>

          <div className="split-hero-right anim-el scale-up del-1">
            <div className="split-hero-image-wrapper">
              <img
                src="/assets/img/hero_trophy.png"
                alt={isStudentLoggedIn ? "Ugham Activities Hub" : "Ugham Events Hub"}
              />
              <div className="floating-badge badge-1">HACKPICK CHENNAI</div>
              <div className="floating-badge badge-2">TOP 100 FINALE</div>
              <div className="floating-badge badge-3">₹90,000 PRIZE POOL</div>
              <div className="floating-badge badge-4">PAID INTERNSHIPS</div>
            </div>
          </div>
        </div>

        <div className="split-hero-bottom-curve">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path
              d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V0C50.62,19.24,115.54,34.42,175.5,45.87,224.23,55.19,274.67,61.1,321.39,56.44Z"
              className="shape-fill"
            ></path>
          </svg>
        </div>
      </section>

      {/* ── 2. FLAGSHIP & UPCOMING EVENTS (VERTICAL LARGE CARDS, NO HORIZONTAL SCROLL) ── */}
      <section id="flagship-showcase" style={{ padding: "70px 0 80px", background: "#f8faff" }}>
        <div className="container" style={{ maxWidth: "1040px", padding: "0 18px" }}>
          <div style={{ marginBottom: "34px", textAlign: "center" }}>
            <span className="section-label">FLAGSHIP &amp; UPCOMING EVENTS</span>
            <h2 className="section-title" style={{ marginBottom: "8px" }}>
              EXPLORE OUR INNOVATION ARENAS
            </h2>
            <p style={{ color: "var(--muted)", fontSize: "15px", margin: "0 auto", maxWidth: "620px" }}>
              Inspect active launched editions below — explore full competition roadmaps, categories, or register your squad directly.
            </p>
          </div>

          {visibleHubEditions.length === 0 ? (
            <div style={{ background: "#ffffff", borderRadius: "24px", border: "1.5px solid #e2e8f0", padding: "56px 24px", textAlign: "center", color: "#64748b" }}>
              Upcoming editions are currently being prepared in administration. Check back soon!
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "32px" }}>
              {visibleHubEditions.map((ed) => {
                const isHp = ed.series === "hackpick" || ed.slug === "hackpick";
                const isSp = ed.series.includes("shepitch");
                const isUpcoming = ed.status === "upcoming";
                const isStopped = Boolean(ed.registrationClosed);

                const accentMain = isHp ? "#2563EB" : "#9333EA";
                const accentBg = isHp ? "rgba(37, 99, 235, 0.09)" : "rgba(192, 38, 211, 0.09)";
                const borderCol = isHp ? "rgba(37, 99, 235, 0.24)" : "rgba(192, 38, 211, 0.24)";
                const btnGrad = isHp
                  ? "linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)"
                  : "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)";
                const logoSrc = isHp
                  ? ed.metadata?.bannerImage || "/assets/img/hackpick-logo-dummy.svg"
                  : ed.metadata?.bannerImage || "/assets/img/shepitch-logo-dummy.svg";

                const highlights =
                  ed.metadata?.quickHighlights && ed.metadata.quickHighlights.length > 0
                    ? ed.metadata.quickHighlights
                    : isHp
                    ? FALLBACK_HACKPICK.metadata!.quickHighlights!
                    : [
                        "National-Level Women's Competition",
                        "Open to Women Students",
                        "2 Pitch Categories",
                        "3 Rounds of Competition",
                        "₹60,000 Total Prize Pool",
                      ];

                const prizeSummary =
                  ed.metadata?.prizeSummary || (isHp ? "₹90,000 Total Cash Prize Pool" : "₹60,000 Total Cash Prize Pool");
                const regWindow =
                  ed.metadata?.registrationWindow || (isHp ? "Dec 8, 2026 – Jan 15, 2027" : "Open Now");

                return (
                  <article
                    key={ed.slug}
                    style={{
                      background: "#ffffff",
                      borderRadius: "28px",
                      border: `1.5px solid ${borderCol}`,
                      boxShadow: isHp
                        ? "0 20px 50px rgba(37, 99, 235, 0.08)"
                        : "0 20px 50px rgba(147, 51, 234, 0.08)",
                      padding: "clamp(22px, 4vw, 38px)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "24px",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    {/* Top Accent Line */}
                    <div
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        height: "4px",
                        background: btnGrad,
                      }}
                    />

                    {/* Top Identity Header: Logo + Titles */}
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "20px", flexWrap: "wrap" }}>
                      <img
                        src={logoSrc}
                        alt={ed.title}
                        style={{
                          width: "84px",
                          height: "84px",
                          borderRadius: "20px",
                          objectFit: "cover",
                          border: `1.5px solid ${borderCol}`,
                          boxShadow: `0 10px 26px ${accentBg}`,
                          flexShrink: 0,
                        }}
                      />

                      <div style={{ flex: 1, minWidth: "240px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 800,
                              padding: "5px 12px",
                              borderRadius: "999px",
                              background: accentBg,
                              color: accentMain,
                              letterSpacing: "0.06em",
                              textTransform: "uppercase",
                            }}
                          >
                            {ed.badgeText}
                          </span>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 800,
                              padding: "5px 12px",
                              borderRadius: "999px",
                              background: isStopped
                                ? "rgba(239,68,68,0.1)"
                                : isUpcoming
                                ? "rgba(245,158,11,0.14)"
                                : "rgba(16,185,129,0.12)",
                              color: isStopped ? "#dc2626" : isUpcoming ? "#b45309" : "#059669",
                            }}
                          >
                            {isStopped ? "● Registrations Closed" : isUpcoming ? "● Launching Soon" : "● Registrations Live"}
                          </span>
                        </div>

                        <h2
                          style={{
                            fontFamily: "'Outfit', sans-serif",
                            fontSize: "clamp(24px, 3.6vw, 34px)",
                            fontWeight: 900,
                            color: "#0f172a",
                            margin: "0 0 6px 0",
                            lineHeight: 1.15,
                          }}
                        >
                          {ed.title}
                        </h2>

                        <div
                          style={{
                            fontSize: "13.5px",
                            fontWeight: 800,
                            letterSpacing: "0.9px",
                            color: accentMain,
                            textTransform: "uppercase",
                          }}
                        >
                          {ed.tagline}
                        </div>
                      </div>
                    </div>

                    {/* Multi-line Content Description */}
                    <p
                      style={{
                        margin: 0,
                        fontSize: "15.5px",
                        color: "#334155",
                        lineHeight: 1.75,
                      }}
                    >
                      {ed.description}
                    </p>

                    {/* Quick Highlights Grid */}
                    <div>
                      <div
                        style={{
                          fontSize: "11.5px",
                          fontWeight: 800,
                          color: "#64748b",
                          textTransform: "uppercase",
                          letterSpacing: "0.7px",
                          marginBottom: "10px",
                        }}
                      >
                        Quick Highlights
                      </div>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                          gap: "10px",
                        }}
                      >
                        {highlights.map((hl) => (
                          <div
                            key={hl}
                            style={{
                              padding: "11px 14px",
                              borderRadius: "12px",
                              background: "#f8fafc",
                              border: "1px solid #e2e8f0",
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              fontSize: "13px",
                              fontWeight: 700,
                              color: "#0f172a",
                            }}
                          >
                            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: accentMain, flexShrink: 0 }} />
                            <span>{hl}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 4 Key Summary Stats */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: "12px",
                      }}
                    >
                      <div style={{ padding: "14px 16px", borderRadius: "14px", background: accentBg }}>
                        <span style={{ fontSize: "11px", fontWeight: 800, color: accentMain, textTransform: "uppercase", display: "block" }}>
                          Prize Pool
                        </span>
                        <strong style={{ fontSize: "14.5px", color: "#0f172a", marginTop: "3px", display: "block" }}>
                          {prizeSummary}
                        </strong>
                      </div>
                      <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                        <span style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", display: "block" }}>
                          Registration Fee &amp; Squad
                        </span>
                        <strong style={{ fontSize: "14.5px", color: "#0f172a", marginTop: "3px", display: "block" }}>
                          {ed.pricingMode === "flat_team" ? `₹${ed.feeAmount} / Team` : `₹${ed.feeAmount} Per Student`} • {ed.teamSizeMin}–{ed.teamSizeMax} Members
                        </strong>
                      </div>
                      <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                        <span style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", display: "block" }}>
                          Competition Structure
                        </span>
                        <strong style={{ fontSize: "14.5px", color: "#0f172a", marginTop: "3px", display: "block" }}>
                          {isHp ? "3 Rounds • Top 100 Finale" : isSp ? "3 Rounds • Top 200 Finale" : "3 Competition Rounds"}
                        </strong>
                      </div>
                      <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                        <span style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", display: "block" }}>
                          Schedule Window
                        </span>
                        <strong style={{ fontSize: "14px", color: "#0f172a", marginTop: "3px", display: "block" }}>
                          {regWindow}
                        </strong>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "12px",
                        alignItems: "center",
                        paddingTop: "6px",
                      }}
                    >
                      <Link
                        href={isUpcoming || isStopped ? "#" : `/register?event=${encodeURIComponent(ed.slug)}`}
                        onClick={(e) => {
                          if (isUpcoming || isStopped) e.preventDefault();
                        }}
                        className="btn-primary"
                        style={{
                          padding: "14px 28px",
                          borderRadius: "12px",
                          background: isUpcoming || isStopped ? "#94a3b8" : btnGrad,
                          textDecoration: "none",
                          fontSize: "14px",
                          fontWeight: 700,
                          pointerEvents: isUpcoming || isStopped ? "none" : "auto",
                        }}
                      >
                        <span>{isStopped ? "Registrations Closed" : isUpcoming ? "Launching Soon" : "Register Now"}</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <line x1="5" y1="12" x2="19" y2="12"></line>
                          <polyline points="12 5 19 12 12 19"></polyline>
                        </svg>
                      </Link>

                      <button
                        type="button"
                        onClick={() => openDetails(ed.slug, "overview")}
                        className="glacier-btn"
                        style={{
                          padding: "13px 22px",
                          borderRadius: "12px",
                          border: `1.5px solid ${borderCol}`,
                          background: "#ffffff",
                          color: "#0f172a",
                          fontSize: "13.5px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "7px",
                        }}
                      >
                        <span>Explore Competition (More Details)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openDetails(ed.slug, "categories")}
                        className="glacier-btn"
                        style={{
                          padding: "13px 20px",
                          borderRadius: "12px",
                          border: "1.5px solid #e2e8f0",
                          background: "#f8fafc",
                          color: accentMain,
                          fontSize: "13.5px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {isSp ? "View Pitch Categories →" : "View Problem Statements →"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── CREATIVE ANIMATED "MORE DETAILS" EXPLORER MODAL ── */}
      <EventDetailsModal
        eventKey={detailsModalEvent}
        initialSection={detailsInitialSection}
        customEdition={
          detailsModalEvent ? liveEditions.find((e) => e.slug === detailsModalEvent) || FALLBACK_HACKPICK : null
        }
        liveFeeAmount={
          detailsModalEvent ? liveEditions.find((e) => e.slug === detailsModalEvent)?.feeAmount : undefined
        }
        livePricingMode={
          detailsModalEvent ? liveEditions.find((e) => e.slug === detailsModalEvent)?.pricingMode : undefined
        }
        onClose={() => setDetailsModalEvent(null)}
        onProceedToRegister={(slug, domainOverride) => {
          setDetailsModalEvent(null);
          const url = domainOverride
            ? `/register?event=${encodeURIComponent(slug)}&domain=${encodeURIComponent(domainOverride)}`
            : `/register?event=${encodeURIComponent(slug)}`;
          router.push(url);
        }}
      />

      {/* ── 3. CHOOSE YOUR EVENTS (MANUAL LEFT/RIGHT ARROWS BELOW, NO AUTOSCROLL) ── */}
      {selectedArenaEdition && (
        <section style={{ padding: "70px 0 96px" }}>
          <div className="container" style={{ maxWidth: "820px", padding: "0 18px" }}>
            <div className="text-center" style={{ marginBottom: "30px" }}>
              <span className="section-label">CHOOSE YOUR EVENTS</span>
              <h2 className="section-title">CHOOSE YOUR EVENTS</h2>
              <p style={{ color: "var(--muted)", fontSize: "14px", marginTop: "8px" }}>
                Use the arrows below to browse live events and click Register to launch your entry on the registration page.
              </p>
            </div>

            {(() => {
              const ed = selectedArenaEdition;
              const isSp = ed.series.includes("shepitch");
              const cardBg = isSp
                ? "linear-gradient(135deg, #1d0f3a 0%, #4c1d95 100%)"
                : "linear-gradient(135deg, #0b1120 0%, #172554 100%)";
              const btnGrad = isSp
                ? "linear-gradient(135deg, #EC4899 0%, #7C3AED 100%)"
                : "linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)";
              const isStopped = Boolean(ed.registrationClosed) || ed.status !== "active";

              return (
                <div
                  style={{
                    borderRadius: "28px",
                    padding: "clamp(24px, 4vw, 38px)",
                    background: cardBg,
                    color: "#ffffff",
                    border: isSp ? "1.5px solid rgba(236,72,153,0.4)" : "1.5px solid rgba(59,130,246,0.45)",
                    boxShadow: isSp ? "0 24px 60px rgba(124,58,237,0.22)" : "0 24px 60px rgba(37,99,235,0.22)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "20px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "14px" }}>
                    <span
                      style={{
                        padding: "6px 14px",
                        borderRadius: "999px",
                        background: btnGrad,
                        color: "#ffffff",
                        fontSize: "11px",
                        fontWeight: 800,
                        letterSpacing: "0.7px",
                        textTransform: "uppercase",
                      }}
                    >
                      {ed.badgeText}
                    </span>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: "28px", fontWeight: 900, color: isSp ? "#f472b6" : "#60a5fa", display: "block", lineHeight: 1 }}>
                        ₹{ed.feeAmount}
                      </span>
                      <span style={{ fontSize: "12px", color: "#cbd5e1" }}>
                        {ed.pricingMode === "per_member" ? "per student" : "per team"}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(24px, 3.5vw, 30px)", fontWeight: 900, margin: "0 0 8px 0", color: "#ffffff" }}>
                      {ed.title}
                    </h3>
                    {ed.scheduleNote && (
                      <div
                        style={{
                          display: "inline-block",
                          padding: "5px 12px",
                          borderRadius: "8px",
                          background: isSp ? "rgba(236,72,153,0.22)" : "rgba(59,130,246,0.22)",
                          border: isSp ? "1px solid rgba(244,114,182,0.35)" : "1px solid rgba(147,197,253,0.35)",
                          fontSize: "12.5px",
                          fontWeight: 700,
                          color: isSp ? "#fce7f3" : "#dbeafe",
                          marginBottom: "12px",
                        }}
                      >
                        {ed.scheduleNote}
                      </div>
                    )}
                    <p style={{ margin: 0, fontSize: "15px", color: "#e2e8f0", lineHeight: 1.7 }}>
                      {ed.description}
                    </p>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "10px" }}>
                    <div style={{ padding: "12px 14px", borderRadius: "12px", background: "rgba(255,255,255,0.08)" }}>
                      <span style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>Squad Size</span>
                      <strong style={{ fontSize: "14px", color: "#ffffff" }}>{ed.teamSizeMin}–{ed.teamSizeMax} Members</strong>
                    </div>
                    <div style={{ padding: "12px 14px", borderRadius: "12px", background: "rgba(255,255,255,0.08)" }}>
                      <span style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>Tracks / Domains</span>
                      <strong style={{ fontSize: "14px", color: "#ffffff" }}>{ed.domains?.length || 6} Categories</strong>
                    </div>
                    <div style={{ padding: "12px 14px", borderRadius: "12px", background: "rgba(255,255,255,0.08)" }}>
                      <span style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>Structure</span>
                      <strong style={{ fontSize: "14px", color: "#ffffff" }}>3 Evaluation Rounds</strong>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    <Link
                      href={isStopped ? "#" : `/register?event=${encodeURIComponent(ed.slug)}`}
                      onClick={(e) => {
                        if (isStopped) e.preventDefault();
                      }}
                      className="btn-primary"
                      style={{
                        flex: 1,
                        minWidth: "200px",
                        justifyContent: "center",
                        padding: "15px 24px",
                        borderRadius: "14px",
                        background: isStopped ? "#64748b" : btnGrad,
                        textDecoration: "none",
                        fontSize: "15px",
                        fontWeight: 700,
                        pointerEvents: isStopped ? "none" : "auto",
                      }}
                    >
                      <span>{isStopped ? "Registrations Closed" : `Register for ${ed.title} →`}</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => openDetails(ed.slug, "overview")}
                      style={{
                        padding: "15px 22px",
                        borderRadius: "14px",
                        border: "1.5px solid rgba(255,255,255,0.28)",
                        background: "rgba(255,255,255,0.08)",
                        color: "#ffffff",
                        fontSize: "14px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      More Details
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Premium Left & Right Arrow Controls Centered Below */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "16px",
                marginTop: "26px",
              }}
            >
              <button
                type="button"
                onClick={handleChoosePrev}
                disabled={visibleHubEditions.length <= 1}
                aria-label="Previous Event"
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "16px",
                  border: "1.5px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: visibleHubEditions.length <= 1 ? "not-allowed" : "pointer",
                  opacity: visibleHubEditions.length <= 1 ? 0.5 : 1,
                  boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
                  transition: "transform 0.16s ease, box-shadow 0.16s ease",
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12"></line>
                  <polyline points="12 19 5 12 12 5"></polyline>
                </svg>
              </button>

              <span
                style={{
                  padding: "9px 18px",
                  borderRadius: "999px",
                  background: "#f8fafc",
                  border: "1.5px solid #e2e8f0",
                  fontSize: "13px",
                  fontWeight: 800,
                  color: "#334155",
                }}
              >
                Event {arenaIdx + 1} of {visibleHubEditions.length}
              </span>

              <button
                type="button"
                onClick={handleChooseNext}
                disabled={visibleHubEditions.length <= 1}
                aria-label="Next Event"
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "16px",
                  border: "none",
                  background: "linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: visibleHubEditions.length <= 1 ? "not-allowed" : "pointer",
                  opacity: visibleHubEditions.length <= 1 ? 0.5 : 1,
                  boxShadow: "0 12px 26px rgba(37, 99, 235, 0.28)",
                  transition: "transform 0.16s ease, box-shadow 0.16s ease",
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
