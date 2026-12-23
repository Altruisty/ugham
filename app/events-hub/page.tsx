"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import EventDetailsModal, { type ModalSectionId } from "@/components/EventDetailsModal";
import RoundCountdown from "@/components/RoundCountdown";
import { UghamCardSkeleton } from "@/components/UghamLoader";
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
      "National-Level Hackathon",
      "3 Rounds of Innovation",
      "299Rs Reg Fee for per Team",
      "25+ Industry Partner for Intern & problem statement",
      "6 Domain of problem statement",
      "Cash Prizes Worth ₹1,00,000",
      "Stipend-Based Internship Opportunities for Winner Teams",
      "Guarantee Project Internship for all 230 finalists",
    ],
    prizeSummary: "₹1,00,000 Total Cash Prize Pool",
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
  const [liveCounts, setLiveCounts] = useState<{
    totalTeams: number;
    totalParticipants: number;
    byEvent: Record<string, { teams: number; participants: number; womensTeams: number }>;
  }>({ totalTeams: 0, totalParticipants: 0, byEvent: {} });

  useEffect(() => {
    const syncAuth = () => {
      if (typeof window !== "undefined") {
        setIsStudentLoggedIn(Boolean(sessionStorage.getItem("ugham_portal_user")));
      }
    };
    syncAuth();
    window.addEventListener("ugham_auth_change", syncAuth);

    const fetchCounts = () => {
      fetch("/api/events/counts")
        .then((res) => res.json())
        .then((d) => {
          if (d?.success) {
            setLiveCounts({
              totalTeams: d.totalTeams || 0,
              totalParticipants: d.totalParticipants || 0,
              byEvent: d.byEvent || {},
            });
          }
        })
        .catch(() => {});
    };

    fetch("/api/events/editions")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.editions)) {
          setLiveEditions(data.editions);
        }
      })
      .catch(() => {})
      .finally(() => setLoadedEditions(true));

    fetchCounts();
    const poll = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      fetchCounts();
    }, 20000);

    const onVisibilityChange = () => {
      if (typeof document !== "undefined" && !document.hidden) {
        fetchCounts();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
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
              <div className="floating-badge badge-2">TOP 250 FINALE</div>
              <div className="floating-badge badge-3">₹1,00,000 PRIZE POOL</div>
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

          {!loadedEditions ? (
            <UghamCardSkeleton count={2} />
          ) : visibleHubEditions.length === 0 ? (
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
                  ed.metadata?.prizeSummary || (isHp ? "₹1,00,000 Total Cash Prize Pool" : "₹60,000 Total Cash Prize Pool");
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

                        {(() => {
                          const isHpName = ed.series === "hackpick" || ed.title.toLowerCase().includes("hackpick");
                          const isSpName = ed.series.includes("shepitch") || ed.title.toLowerCase().includes("shepitch");
                          const brandHead = isHpName ? "HackPick" : isSpName ? "ShePitch" : ed.title;
                          const editionSub = isHpName
                            ? ed.title.replace(/^hackpick\s*/i, "").trim() || `Chennai Edition${ed.editionNumber > 1 ? ` ${ed.editionNumber}` : ""}`
                            : isSpName
                              ? ed.title.replace(/^shepitch\s*/i, "").trim() || `Edition ${ed.editionNumber}`
                              : "";
                          return (
                            <>
                              <h2
                                style={{
                                  fontFamily: "'Outfit', sans-serif",
                                  fontSize: "clamp(26px, 3.8vw, 36px)",
                                  fontWeight: 900,
                                  color: "#0f172a",
                                  margin: "0 0 2px 0",
                                  lineHeight: 1.1,
                                }}
                              >
                                {brandHead}
                              </h2>
                              {editionSub && (
                                <div style={{ fontSize: "15.5px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                                  {editionSub}
                                </div>
                              )}
                            </>
                          );
                        })()}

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
                          {isHp ? "3 Rounds • Top 250 Finale" : isSp ? "3 Rounds • Top 200 Finale" : "3 Competition Rounds"}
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

                    {/* Real-Time Counts & BIG Round 1 Starts Timer */}
                    {(() => {
                      const evStats = liveCounts.byEvent[ed.slug.toLowerCase()] || { teams: 0, participants: 0, womensTeams: 0 };
                      return (
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap", fontSize: "13.5px", color: "#334155", padding: "10px 14px", borderRadius: "12px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                            <span>
                              Live Registered Teams: <strong style={{ color: accentMain }}>{evStats.teams}</strong>
                            </span>
                            <span>•</span>
                            <span>
                              Participants Joined: <strong style={{ color: "#0f172a" }}>{evStats.participants}</strong>
                            </span>
                          </div>
                          <RoundCountdown
                            size="lg"
                            accentColor={accentMain}
                            label="Round 1 Starts In"
                            targetIso={isHp ? "2027-01-22T09:00:00+05:30" : "2027-03-01T09:00:00+05:30"}
                          />
                        </div>
                      );
                    })()}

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

      {/* ── 3. CHOOSE YOUR EVENTS (THEMEFOREST EDITORIAL CARD + LIVE TIMERS) ── */}
      {selectedArenaEdition && (
        <section style={{ padding: "64px 0 96px" }}>
          <div className="container" style={{ maxWidth: "960px", padding: "0 18px" }}>
            <div className="text-center" style={{ marginBottom: "28px" }}>
              <h2 className="section-title" style={{ marginBottom: "8px" }}>CHOOSE YOUR EVENTS</h2>
              <p style={{ color: "var(--muted)", fontSize: "15px", margin: "0 auto", maxWidth: "560px" }}>
                Compare active events, inspect live team registrations and round timers, and start your registration.
              </p>
            </div>

            {(() => {
              const ed = selectedArenaEdition;
              const isSp = ed.series.includes("shepitch");
              const isHp = ed.series === "hackpick" || ed.title.toLowerCase().includes("hackpick");
              const isStopped = Boolean(ed.registrationClosed) || ed.status !== "active";
              const brandTop = isHp ? "HackPick" : isSp ? "ShePitch" : ed.title;
              const editionBottom = isHp
                ? ed.title.replace(/^hackpick\s*/i, "").trim() || `Chennai Edition${ed.editionNumber > 1 ? ` ${ed.editionNumber}` : ""}`
                : isSp
                  ? ed.title.replace(/^shepitch\s*/i, "").trim() || `Edition ${ed.editionNumber}`
                  : "";
              const startDateLabel =
                ed.rounds?.[0]?.shortDate || (isHp ? "Jan 22, 2027" : "TBA");

              return (
                <div className={`ugham-gecko-card ${isSp ? "shepitch" : "hackpick"}`}>
                  <div className="ugham-gecko-title-card">
                    <p>{brandTop} • {editionBottom || "Official"}</p>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M10.277 16.515c.005-.11.187-.154.24-.058c.254.45.686 1.111 1.177 1.412c.49.3 1.275.386 1.791.408c.11.005.154.186.058.24c-.45.254-1.111.686-1.412 1.176s-.386 1.276-.408 1.792c-.005.11-.187.153-.24.057c-.254-.45-.686-1.11-1.176-1.411s-1.276-.386-1.792-.408c-.11-.005-.153-.187-.057-.24c.45-.254 1.11-.686 1.411-1.177c.301-.49.386-1.276.408-1.791m8.215-1c-.008-.11-.2-.156-.257-.062c-.172.283-.421.623-.697.793s-.693.236-1.023.262c-.11.008-.155.2-.062.257c.283.172.624.42.793.697s.237.693.262 1.023c.009.11.2.155.258.061c.172-.282.42-.623.697-.792s.692-.237 1.022-.262c.11-.009.156-.2.062-.258c-.283-.172-.624-.42-.793-.697s-.236-.692-.262-1.022M14.704 4.002l-.242-.306c-.937-1.183-1.405-1.775-1.95-1.688c-.545.088-.806.796-1.327 2.213l-.134.366c-.149.403-.223.604-.364.752c-.143.148-.336.225-.724.38l-.353.141l-.248.1c-1.2.48-1.804.753-1.881 1.283c-.082.565.49 1.049 1.634 2.016l.296.25c.325.275.488.413.58.6c.094.187.107.403.134.835l.024.393c.093 1.52.14 2.28.634 2.542s1.108-.147 2.336-.966l.318-.212c.35-.233.524-.35.723-.381c.2-.032.402.024.806.136l.368.102c1.422.394 2.133.591 2.52.188c.388-.403.196-1.14-.19-2.613l-.099-.381c-.11-.419-.164-.628-.134-.835s.142-.389.365-.752l.203-.33c.786-1.276 1.179-1.914.924-2.426c-.254-.51-.987-.557-2.454-.648l-.379-.024c-.417-.026-.625-.039-.806-.135c-.18-.096-.314-.264-.58-.6m-5.869 9.324C6.698 14.37 4.919 16.024 4.248 18c-.752-4.707.292-7.747 1.965-9.637c.144.295.332.539.5.73c.35.396.852.82 1.362 1.251l.367.31l.17.145c.005.064.01.14.015.237l.03.485c.04.655.08 1.294.178 1.805"
                      />
                    </svg>
                  </div>

                  <div className="ugham-gecko-content">
                    <div>
                      <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "28px", fontWeight: 900, color: "#ffffff", lineHeight: 1.15 }}>
                        {brandTop}
                      </div>
                      {editionBottom && (
                        <div style={{ fontSize: "14px", fontWeight: 700, color: isSp ? "#f9a8d4" : "#93c5fd", marginTop: "4px" }}>
                          {editionBottom}
                        </div>
                      )}
                    </div>

                    {/* Payment on Left + Key Event Highlights Opposite on Right */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "16px",
                        padding: "14px 16px",
                        borderRadius: "14px",
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid rgba(255, 255, 255, 0.12)",
                      }}
                    >
                      <div>
                        <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "4px" }}>
                          Registration Fee
                        </span>
                        <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                          <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "38px", fontWeight: 900, color: "#ffffff", lineHeight: 1 }}>
                            ₹{ed.feeAmount}
                          </span>
                          <span style={{ fontSize: "13.5px", color: "#cbd5e1", fontWeight: 600 }}>
                            {ed.pricingMode === "per_member" ? "/ student" : "/ team"}
                          </span>
                        </div>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px", textAlign: "right" }}>
                        <span
                          style={{
                            fontSize: "12px",
                            fontWeight: 800,
                            color: "#ffffff",
                            padding: "5px 12px",
                            borderRadius: "8px",
                            background: isSp ? "rgba(236, 72, 153, 0.22)" : "rgba(37, 99, 235, 0.24)",
                            border: isSp ? "1px solid rgba(244, 114, 182, 0.45)" : "1px solid rgba(96, 165, 250, 0.45)",
                          }}
                        >
                          {isHp ? "Prize Pool: ₹1,00,000 + Internships" : "Prize Pool: ₹60,000 + Recognition"}
                        </span>
                        <span style={{ fontSize: "12.5px", color: "#cbd5e1", fontWeight: 600 }}>
                          {ed.teamSizeMin === ed.teamSizeMax
                            ? `${ed.teamSizeMax} Member Squad`
                            : `${ed.teamSizeMin}–${ed.teamSizeMax} Members`} • 3 Competition Rounds
                        </span>
                      </div>
                    </div>

                    <div style={{ padding: "12px 16px", borderRadius: "12px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "12.5px", color: "#94a3b8", fontWeight: 700 }}>Round 1 Starts On</span>
                      <strong style={{ fontSize: "14px", color: "#ffffff" }}>{startDateLabel}</strong>
                    </div>

                    <RoundCountdown
                      size="lg"
                      darkSurface
                      accentColor={isSp ? "#f472b6" : "#60a5fa"}
                      label="Round 1 Starts In"
                      targetIso={isHp ? "2027-01-22T09:00:00+05:30" : "2027-03-01T09:00:00+05:30"}
                    />

                    <Link
                      href={isStopped ? "#" : `/register?event=${encodeURIComponent(ed.slug)}`}
                      onClick={(e) => {
                        if (isStopped) e.preventDefault();
                      }}
                      className="ugham-gecko-btn"
                      style={isStopped ? { background: "#475569", pointerEvents: "none" } : undefined}
                    >
                      {isStopped ? "Registrations Closed" : "Register Now →"}
                    </Link>
                  </div>
                </div>
              );
            })()}

            {/* ONLY Prev & Next Buttons Below (Adapted from Uiverse.io by Jedi-hongbin - modern-sloth-8) */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "18px",
                marginTop: "24px",
              }}
            >
              <button
                type="button"
                onClick={handleChoosePrev}
                disabled={visibleHubEditions.length <= 1}
                className="ugham-sloth-btn ugham-sloth-prev"
              >
                <svg height="16" width="16" xmlns="http://www.w3.org/2000/svg" version="1.1" viewBox="0 0 1024 1024">
                  <path d="M874.690416 495.52477c0 11.2973-9.168824 20.466124-20.466124 20.466124l-604.773963 0 188.083679 188.083679c7.992021 7.992021 7.992021 20.947078 0 28.939099-4.001127 3.990894-9.240455 5.996574-14.46955 5.996574-5.239328 0-10.478655-1.995447-14.479783-5.996574l-223.00912-223.00912c-3.837398-3.837398-5.996574-9.046027-5.996574-14.46955 0-5.433756 2.159176-10.632151 5.996574-14.46955l223.019353-223.029586c7.992021-7.992021 20.957311-7.992021 28.949332 0 7.992021 8.002254 7.992021 20.957311 0 28.949332l-188.073446 188.073446 604.753497 0C865.521592 475.058646 874.690416 484.217237 874.690416 495.52477z" />
                </svg>
                <span>Prev</span>
              </button>

              <button
                type="button"
                onClick={handleChooseNext}
                disabled={visibleHubEditions.length <= 1}
                className="ugham-sloth-btn ugham-sloth-next"
              >
                <span>Next</span>
                <svg height="16" width="16" xmlns="http://www.w3.org/2000/svg" version="1.1" viewBox="0 0 1024 1024">
                  <path d="M149.309584 495.52477c0 11.2973 9.168824 20.466124 20.466124 20.466124l604.773963 0-188.083679 188.083679c-7.992021 7.992021-7.992021 20.947078 0 28.939099 4.001127 3.990894 9.240455 5.996574 14.46955 5.996574 5.239328 0 10.478655-1.995447 14.479783-5.996574l223.00912-223.00912c3.837398-3.837398 5.996574-9.046027 5.996574-14.46955 0-5.433756-2.159176-10.632151-5.996574-14.46955l-223.019353-223.029586c-7.992021-7.992021-20.957311-7.992021-28.949332 0-7.992021 8.002254-7.992021 20.957311 0 28.949332l188.073446 188.073446-604.753497 0C158.478408 475.058646 149.309584 484.217237 149.309584 495.52477z" />
                </svg>
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
