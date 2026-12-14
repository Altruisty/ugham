"use client";

import { useState } from "react";
import Link from "next/link";
import CustomSelect from "@/components/CustomSelect";

interface PartnerCategorySpec {
  id: string;
  title: string;
  subtitle?: string;
  summary: string;
  accent: string;
  leftHeading: string;
  rightHeading: string;
  expectations: string[];
  benefits: string[];
}

const PARTNER_CATEGORIES: PartnerCategorySpec[] = [
  {
    id: "educational",
    title: "Educational Institutions",
    summary:
      "Build academic connections, encourage student innovation and create opportunities for collaborative learning.",
    accent: "#7C3AED",
    leftHeading: "WHAT WE EXPECT FROM YOU / ROLE & REQUIREMENTS",
    rightHeading: "WHAT YOU GET FROM UGHAM / PARTNER BENEFITS",
    expectations: [
      "Encourage students to participate in UGHAM programmes, events and innovation challenges.",
      "Help identify and nominate talented students and innovative teams.",
      "Provide academic guidance and faculty coordinators to support participants.",
      "Promote UGHAM activities through institutional communication channels.",
      "Support student participation through necessary permissions and coordination.",
      "Encourage interdisciplinary collaboration, research and project development.",
      "Facilitate access to institutional resources and infrastructure wherever possible.",
    ],
    benefits: [
      "Recognition as an official UGHAM Educational Partner.",
      "Opportunities for students to participate in national-level innovation programmes.",
      "Access to industry experts, mentors, investors and startup networks.",
      "Increased institutional visibility through UGHAM events and promotions.",
      "Opportunities for students to showcase their projects and innovations.",
      "Exposure to entrepreneurship, industry practices and emerging technologies.",
      "Opportunities for long-term academic and innovation collaborations.",
    ],
  },
  {
    id: "industry",
    title: "Industry Partners",
    summary:
      "Connect industry expertise with emerging talent and explore opportunities for professional exposure and knowledge exchange.",
    accent: "#2563EB",
    leftHeading: "ROLE & REQUIREMENTS",
    rightHeading: "PARTNER BENEFITS",
    expectations: [
      "Internship for top performing students or team.",
      "Provide technology knowledge, tools, APIs, or infrastructure support.",
      "Support participants with technical guidance, workshops, or master classes.",
      "Help prototype development through technical guidance.",
      "Offer technical mentors or experts for evaluation rounds.",
    ],
    benefits: [
      "Brand visibility across all event platforms and promotions.",
      "Direct access to innovative student projects and early adopters.",
      "Opportunity to integrate your product within student solutions.",
      "Talent scouting and recruitment opportunities.",
      "Opportunity to continue long-term engagement with promising teams (advisory roles with equity on the innovation with mutual agreement between both of you).",
      "Recognition as an official Industry Partner.",
    ],
  },
  {
    id: "startups",
    title: "Startups & Entrepreneurs",
    summary:
      "Connect with aspiring innovators, exchange ideas and explore opportunities to build and grow ventures.",
    accent: "#EC4899",
    leftHeading: "WHAT WE EXPECT FROM YOU / ROLE & REQUIREMENTS",
    rightHeading: "WHAT YOU GET FROM UGHAM / PARTNER BENEFITS",
    expectations: [
      "Share entrepreneurial experiences, insights and startup journeys with participants.",
      "Provide practical guidance on idea validation and business development.",
      "Support students in understanding real-world startup challenges.",
      "Participate in networking sessions, workshops and innovation activities.",
      "Share knowledge on product development, customer discovery and market research.",
      "Encourage collaboration between emerging founders and student innovators.",
      "Provide feedback and guidance to help promising ideas develop further.",
    ],
    benefits: [
      "Recognition as an official UGHAM Startup & Entrepreneur Partner.",
      "Access to innovative student ideas and emerging entrepreneurial talent.",
      "Opportunities to connect with aspiring founders and innovators.",
      "Networking opportunities with mentors, investors and industry professionals.",
      "Brand visibility across UGHAM platforms and events.",
      "Opportunities to discover potential co-founders, collaborators and talent.",
      "Opportunities for long-term engagement with promising student-led ventures.",
    ],
  },
  {
    id: "mentors",
    title: "Mentors & Professionals",
    summary:
      "Share industry knowledge, provide guidance and support the development of emerging talent.",
    accent: "#9333EA",
    leftHeading: "REQUIREMENTS",
    rightHeading: "MENTOR BENEFITS",
    expectations: [
      "Provide guidance to student teams on idea validation, product development, and execution.",
      "Support participants in refining their innovation, business model, and pitch strategy.",
      "Participate in mentoring sessions during online/offline audition rounds.",
      "Offer actionable feedback to help teams improve and progress.",
      "Contribute expertise in domains such as technology, business, design, marketing, or operations.",
      "Conduct masterclasses, workshops, or speaker sessions.",
    ],
    benefits: [
      "Recognition as an official UGHAM Mentor.",
      "Opportunity to work closely with high-potential student startups.",
      "Network with fellow mentors, investors, incubators, and industry leaders.",
      "Opportunity to continue long-term engagement with promising teams (advisory roles with equity on the innovation with mutual agreement between both of you).",
    ],
  },
  {
    id: "incubation",
    title: "Incubation & Innovation Centres",
    summary:
      "Support entrepreneurship, student-led innovation and early-stage product development.",
    accent: "#0EA5E9",
    leftHeading: "ROLE & REQUIREMENTS",
    rightHeading: "PARTNER BENEFITS",
    expectations: [
      "Provide Mentor or experts for evaluation rounds for our program.",
      "Provide incubation support for shortlisted teams.",
      "Offer workspace, mentorship, business guidance & prototype development.",
      "Support in scaling and commercialization of ideas.",
    ],
    benefits: [
      "Early access to high-potential Innovation and ideas.",
      "Co-branding as an official Incubation Partner.",
      "Increased visibility among student founders across India.",
      "Opportunity to host or co-host innovation activities with us.",
    ],
  },
  {
    id: "ecosystem",
    title: "Community & Ecosystem Partners",
    summary:
      "Work together to strengthen communities, expand networks and create meaningful opportunities.",
    accent: "#10B981",
    leftHeading: "ROLE & REQUIREMENTS",
    rightHeading: "PARTNER BENEFITS",
    expectations: [
      "Provide Mentor or experts for evaluation rounds for our program.",
      "Provide policy guidance, startup ecosystem insights, and awareness sessions.",
      "Support with expert speakers, workshops, and educational content.",
      "Facilitate awareness around government schemes and initiatives.",
      "Guide participants on compliance, grants, and regulatory frameworks.",
    ],
    benefits: [
      "Outreach to a nationwide student innovation community.",
      "Promotion of government initiatives and startup schemes.",
      "Recognition as an official Ecosystem Partner.",
      "Engagement with early-stage innovators and future entrepreneurs.",
      "Strengthening innovation ecosystem impact.",
    ],
  },
  {
    id: "investment",
    title: "Investment Partners",
    subtitle: "VC Firms / Angel Networks / Investor Forums",
    summary:
      "Connect with emerging founders and discover promising innovations with investment potential.",
    accent: "#C026D3",
    leftHeading: "ROLE & REQUIREMENTS",
    rightHeading: "PARTNER BENEFITS",
    expectations: [
      "Participate in evaluation panels and final jury rounds.",
      "Provide funding opportunities for high-potential startups.",
      "Offer mentorship on business models, scaling, and investment readiness.",
      "Engage in investor pitch sessions during the Grand Finale.",
    ],
    benefits: [
      "Early-stage deal flow from across India.",
      "Brand positioning as an official Investment Partner.",
      "Opportunity to discover and invest in breakthrough innovations.",
      "Direct interaction with emerging founders and innovators.",
    ],
  },
];

const CORE_FOCUS_AREAS = [
  {
    num: "01",
    title: "Education Empowerment",
    desc: "Creating opportunities for students and aspiring professionals through knowledge sharing, skill development and practical learning experiences.",
    grad: "linear-gradient(135deg, #7C3AED 0%, #9333EA 100%)",
  },
  {
    num: "02",
    title: "Innovation Enabling",
    desc: "Encouraging creative thinking, problem-solving and innovative ideas through collaborative initiatives.",
    grad: "linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)",
  },
  {
    num: "03",
    title: "Product Building",
    desc: "Supporting the transformation of ideas into practical products through guidance, development and collaborative efforts.",
    grad: "linear-gradient(135deg, #EC4899 0%, #C026D3 100%)",
  },
  {
    num: "04",
    title: "Venture Creation",
    desc: "Encouraging entrepreneurship and supporting early-stage ideas as they progress towards building meaningful ventures.",
    grad: "linear-gradient(135deg, #6366F1 0%, #7C3AED 100%)",
  },
];

const WHY_PARTNER_BENEFITS = [
  "Access to a growing network of students, innovators and professionals.",
  "Opportunities to connect academic learning with industry requirements.",
  "Knowledge sharing and professional networking.",
  "Support for innovation and entrepreneurial initiatives.",
  "Opportunities to participate in collaborative projects.",
  "Building long-term relationships within the innovation ecosystem.",
];

const APPROACH_STEPS = [
  { num: "01", title: "Connect", desc: "Establish meaningful connections with UGHAM." },
  { num: "02", title: "Explore", desc: "Identify common interests and collaboration opportunities." },
  { num: "03", title: "Collaborate", desc: "Work together on mutually beneficial initiatives." },
  { num: "04", title: "Grow", desc: "Build lasting relationships and create a wider impact." },
];

export default function CollaborationPage() {
  const [expandedCardId, setExpandedCardId] = useState<string | null>("educational");
  const [activePartnerModal, setActivePartnerModal] = useState<PartnerCategorySpec | null>(null);

  // Host an event / Partner form state
  const [partnerName, setPartnerName] = useState("");
  const [partnerEmail, setPartnerEmail] = useState("");
  const [partnerPhone, setPartnerPhone] = useState("");
  const [partnerCategory, setPartnerCategory] = useState("Host an Event With Us");
  const [partnerNotes, setPartnerNotes] = useState("");
  const [submittingForm, setSubmittingForm] = useState(false);
  const [submittedForm, setSubmittedForm] = useState(false);
  const [formError, setFormError] = useState("");

  const scrollToHostForm = (preselectedReason?: string) => {
    if (preselectedReason) setPartnerCategory(preselectedReason);
    setActivePartnerModal(null);
    setTimeout(() => {
      document.getElementById("host-event-form")?.scrollIntoView({ behavior: "smooth" });
    }, 80);
  };

  const handleHostFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerName.trim() || !partnerEmail.trim() || !partnerPhone.trim()) return;
    setSubmittingForm(true);
    setFormError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: partnerName.trim(),
          email: partnerEmail.trim(),
          phone: partnerPhone.trim(),
          reason: partnerNotes.trim()
            ? `${partnerCategory} — ${partnerNotes.trim()}`
            : partnerCategory,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to send partnership inquiry.");
      setSubmittedForm(true);
    } catch (err: any) {
      setFormError(err.message || "Unable to submit request.");
    } finally {
      setSubmittingForm(false);
    }
  };

  return (
    <>
      {/* ── 1. MOTION-INSPIRED HERO SECTION ── */}
      <section
        className="split-hero"
        style={{
          paddingTop: "145px",
          paddingBottom: "88px",
          background: "radial-gradient(circle at 20% 15%, rgba(124,58,237,0.12) 0%, rgba(236,72,153,0.06) 35%, #ffffff 78%)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Ambient Motion Backdrop Orbs */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: "-60px",
            right: "8%",
            width: "340px",
            height: "340px",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(37,99,235,0.14) 0%, transparent 70%)",
            filter: "blur(45px)",
            pointerEvents: "none",
          }}
        />

        <div className="split-hero-container">
          <div className="split-hero-left">
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "6px 16px",
                borderRadius: "999px",
                background: "rgba(124, 58, 237, 0.1)",
                border: "1px solid rgba(124, 58, 237, 0.22)",
                color: "#7C3AED",
                fontSize: "12px",
                fontWeight: 800,
                letterSpacing: "1px",
                textTransform: "uppercase",
                marginBottom: "18px",
              }}
            >
              <span>UGHAM COLLABORATION ECOSYSTEM</span>
            </div>

            <h1 className="split-hero-title anim-el slide-right" style={{ lineHeight: 1.14 }}>
              Partner with us. <span className="highlight">Grow Together</span>
            </h1>

            <p className="split-hero-desc anim-el slide-right del-1" style={{ fontSize: "16.5px", lineHeight: 1.75 }}>
              At Ugham, innovation grows through collaboration. We partner with colleges, investors, and mentors to foster a rich ecosystem.
            </p>

            <div className="split-hero-buttons anim-el slide-right del-2" style={{ marginTop: "28px" }}>
              <button
                type="button"
                onClick={() => scrollToHostForm("Host an Event With Us")}
                className="btn-primary"
                style={{ padding: "16px 32px", borderRadius: "14px", border: "none", cursor: "pointer" }}
              >
                <span>Become a Partner</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>

              <a
                href="#who-can-collaborate"
                className="btn-outline"
                style={{ padding: "16px 28px", borderRadius: "14px" }}
              >
                <span>Explore Partner Tracks</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </a>
            </div>
          </div>

          <div className="split-hero-right anim-el scale-up del-1">
            <div className="split-hero-image-wrapper">
              <img src="/assets/img/hero_handshake.png" alt="UGHAM Collaboration Ecosystem" />
              <div className="floating-badge badge-1">EDUCATIONAL INSTITUTIONS</div>
              <div className="floating-badge badge-2">INDUSTRY PARTNERS</div>
              <div className="floating-badge badge-3">MENTORS &amp; STARTUPS</div>
              <div className="floating-badge badge-4">VENTURE INVESTORS</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. ABOUT OUR COLLABORATION ECOSYSTEM ── */}
      <section style={{ padding: "84px 0", background: "#fcfaff" }}>
        <div className="container" style={{ maxWidth: "1020px", padding: "0 20px" }}>
          <div
            style={{
              background: "#ffffff",
              borderRadius: "28px",
              border: "1.5px solid rgba(124, 58, 237, 0.16)",
              boxShadow: "0 24px 60px rgba(124, 58, 237, 0.07)",
              padding: "clamp(26px, 4vw, 48px)",
            }}
          >
            <span className="section-label">ABOUT OUR COLLABORATION ECOSYSTEM</span>
            <h2
              style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: "clamp(26px, 3.8vw, 38px)",
                fontWeight: 900,
                color: "#0f172a",
                margin: "8px 0 18px",
                lineHeight: 1.2,
              }}
            >
              Building Connections. <span className="highlight">Creating Opportunities.</span>
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "14px", fontSize: "16px", color: "#334155", lineHeight: 1.75 }}>
              <p style={{ margin: 0 }}>
                UGHAM is an innovation-driven ecosystem focused on empowering individuals, enabling innovation, building products and supporting venture creation.
              </p>
              <p style={{ margin: 0 }}>
                Through strategic collaborations, we connect academic knowledge with industry experience, encourage entrepreneurial thinking and create opportunities for individuals and organisations to learn, build and grow together.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. OUR CORE FOCUS AREAS ── */}
      <section style={{ padding: "80px 0", background: "#ffffff" }}>
        <div className="container" style={{ maxWidth: "1140px", padding: "0 20px" }}>
          <div className="text-center" style={{ marginBottom: "42px" }}>
            <span className="section-label">PILLARS OF IMPACT</span>
            <h2 className="section-title">OUR CORE FOCUS AREAS</h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "20px" }}>
            {CORE_FOCUS_AREAS.map((area) => (
              <div
                key={area.num}
                className="glacier-card"
                style={{
                  background: "#f8fafc",
                  borderRadius: "24px",
                  border: "1.5px solid #e2e8f0",
                  padding: "28px 24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "4px", background: area.grad }} />
                <span
                  style={{
                    alignSelf: "flex-start",
                    padding: "5px 12px",
                    borderRadius: "999px",
                    background: area.grad,
                    color: "#ffffff",
                    fontSize: "11.5px",
                    fontWeight: 800,
                  }}
                >
                  {area.num}
                </span>
                <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                  {area.title}
                </h3>
                <p style={{ margin: 0, fontSize: "14px", color: "#475569", lineHeight: 1.65 }}>
                  {area.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. WHO CAN COLLABORATE WITH US? (7 EXPANDABLE LIST CARDS + 2-COLUMN POP-UP) ── */}
      <section
        id="who-can-collaborate"
        style={{
          padding: "88px 0",
          background: "linear-gradient(180deg, #0f172a 0%, #1e1b4b 100%)",
          color: "#ffffff",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div className="container" style={{ maxWidth: "1060px", padding: "0 20px", position: "relative", zIndex: 2 }}>
          <div className="text-center" style={{ marginBottom: "44px" }}>
            <span
              style={{
                display: "inline-block",
                padding: "6px 16px",
                borderRadius: "999px",
                background: "rgba(192, 38, 211, 0.22)",
                border: "1px solid rgba(244, 114, 182, 0.35)",
                color: "#f9a8d4",
                fontSize: "11.5px",
                fontWeight: 800,
                letterSpacing: "1px",
                textTransform: "uppercase",
                marginBottom: "12px",
              }}
            >
              7 PARTNERSHIP PATHWAYS
            </span>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(28px, 4.5vw, 40px)", fontWeight: 900, margin: "0 0 10px" }}>
              Who Can Collaborate With Us?
            </h2>
            <p style={{ color: "#cbd5e1", fontSize: "15px", maxWidth: "600px", margin: "0 auto" }}>
              Expand any partner track below and click <strong>Collaborate with Us</strong> to inspect full roles, requirements, and partner benefits.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {PARTNER_CATEGORIES.map((cat, idx) => {
              const isExpanded = expandedCardId === cat.id;
              return (
                <div
                  key={cat.id}
                  style={{
                    borderRadius: "22px",
                    background: isExpanded ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.05)",
                    border: isExpanded ? `1.5px solid ${cat.accent}` : "1.5px solid rgba(255,255,255,0.14)",
                    backdropFilter: "blur(16px)",
                    WebkitBackdropFilter: "blur(16px)",
                    padding: "22px 24px",
                    transition: "all 0.25s ease",
                  }}
                >
                  <div
                    onClick={() => setExpandedCardId(isExpanded ? null : cat.id)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "14px",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ flex: 1, minWidth: "240px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "6px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            padding: "3px 10px",
                            borderRadius: "999px",
                            background: cat.accent,
                            color: "#ffffff",
                          }}
                        >
                          0{idx + 1}
                        </span>
                        <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "21px", fontWeight: 900, margin: 0, color: "#ffffff" }}>
                          {cat.title}
                        </h3>
                        {cat.subtitle && (
                          <span style={{ fontSize: "12px", fontWeight: 700, color: "#f9a8d4" }}>
                            ({cat.subtitle})
                          </span>
                        )}
                      </div>
                      <p style={{ margin: 0, fontSize: "14px", color: "#cbd5e1", lineHeight: 1.6 }}>
                        {cat.summary}
                      </p>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePartnerModal(cat);
                        }}
                        style={{
                          padding: "11px 20px",
                          borderRadius: "12px",
                          background: "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)",
                          border: "none",
                          color: "#ffffff",
                          fontSize: "13px",
                          fontWeight: 700,
                          cursor: "pointer",
                          boxShadow: "0 8px 20px rgba(124, 58, 237, 0.35)",
                        }}
                      >
                        Collaborate with Us →
                      </button>
                      <span
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "50%",
                          background: "rgba(255,255,255,0.1)",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "14px",
                          fontWeight: 800,
                          color: "#ffffff",
                          transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                          transition: "transform 0.2s ease",
                        }}
                      >
                        ▾
                      </span>
                    </div>
                  </div>

                  {isExpanded && (
                    <div
                      style={{
                        marginTop: "18px",
                        paddingTop: "18px",
                        borderTop: "1px solid rgba(255,255,255,0.12)",
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                        gap: "16px",
                      }}
                    >
                      <div style={{ padding: "14px 16px", borderRadius: "14px", background: "rgba(255,255,255,0.06)" }}>
                        <div style={{ fontSize: "11px", fontWeight: 800, color: "#93c5fd", marginBottom: "8px", letterSpacing: "0.06em" }}>
                          {cat.leftHeading}
                        </div>
                        <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: "#e2e8f0", lineHeight: 1.65 }}>
                          {cat.expectations.slice(0, 3).map((pt) => (
                            <li key={pt}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                      <div style={{ padding: "14px 16px", borderRadius: "14px", background: "rgba(255,255,255,0.06)" }}>
                        <div style={{ fontSize: "11px", fontWeight: 800, color: "#f9a8d4", marginBottom: "8px", letterSpacing: "0.06em" }}>
                          {cat.rightHeading}
                        </div>
                        <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: "#e2e8f0", lineHeight: 1.65 }}>
                          {cat.benefits.slice(0, 3).map((pt) => (
                            <li key={pt}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 5. WHY PARTNER WITH UGHAM? ── */}
      <section style={{ padding: "84px 0", background: "#fcfaff" }}>
        <div className="container" style={{ maxWidth: "1100px", padding: "0 20px" }}>
          <div className="text-center" style={{ marginBottom: "40px" }}>
            <span className="section-label">MUTUAL ECOSYSTEM VALUE</span>
            <h2 className="section-title">Why Partner With UGHAM?</h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "18px" }}>
            {WHY_PARTNER_BENEFITS.map((benefit, bIdx) => (
              <div
                key={benefit}
                style={{
                  background: "#ffffff",
                  borderRadius: "18px",
                  border: "1.5px solid #e2e8f0",
                  padding: "22px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "14px",
                  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.03)",
                }}
              >
                <span
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "10px",
                    background: "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)",
                    color: "#ffffff",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "13px",
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                >
                  0{bIdx + 1}
                </span>
                <p style={{ margin: 0, fontSize: "14.5px", fontWeight: 600, color: "#0f172a", lineHeight: 1.6 }}>
                  {benefit}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 6. OUR COLLABORATION APPROACH ── */}
      <section style={{ padding: "80px 0", background: "#ffffff" }}>
        <div className="container" style={{ maxWidth: "1140px", padding: "0 20px" }}>
          <div className="text-center" style={{ marginBottom: "42px" }}>
            <span className="section-label">OUR COLLABORATION APPROACH</span>
            <h2 className="section-title">Together, We Create More Possibilities.</h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "20px" }}>
            {APPROACH_STEPS.map((st) => (
              <div
                key={st.num}
                style={{
                  padding: "26px 22px",
                  borderRadius: "22px",
                  background: "linear-gradient(135deg, #f8fafc 0%, #faf5ff 100%)",
                  border: "1.5px solid rgba(124, 58, 237, 0.18)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <span style={{ fontSize: "12px", fontWeight: 900, color: "#7C3AED", letterSpacing: "0.08em" }}>
                  STEP {st.num}
                </span>
                <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "21px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                  {st.title}
                </h3>
                <p style={{ margin: 0, fontSize: "14px", color: "#475569", lineHeight: 1.6 }}>
                  {st.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 7. COLLABORATION ENQUIRY CTA + HOST AN EVENT WITH US FORM ── */}
      <section
        style={{
          padding: "80px 0 110px",
          background: "linear-gradient(135deg, #1d0f3a 0%, #3b0764 55%, #831843 100%)",
          color: "#ffffff",
        }}
      >
        <div className="container" style={{ maxWidth: "960px", padding: "0 20px" }}>
          <div className="text-center" style={{ marginBottom: "40px" }}>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(28px, 4.5vw, 42px)", fontWeight: 900, margin: "0 0 12px" }}>
              Have an Idea? Let&apos;s Collaborate.
            </h2>
            <p style={{ fontSize: "16px", color: "#e9d5ff", maxWidth: "660px", margin: "0 auto 24px", lineHeight: 1.7 }}>
              Whether you represent an institution, company, startup or professional community, UGHAM welcomes opportunities to connect and explore meaningful collaborations.
            </p>
            <button
              type="button"
              onClick={() => scrollToHostForm("Host an Event With Us")}
              style={{
                padding: "15px 34px",
                borderRadius: "14px",
                border: "none",
                background: "#ffffff",
                color: "#7C3AED",
                fontSize: "15px",
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: "0 14px 32px rgba(0,0,0,0.22)",
              }}
            >
              Become a Partner →
            </button>
          </div>

          {/* Embedded "Host an Event With Us" Form */}
          <div
            id="host-event-form"
            style={{
              background: "#ffffff",
              color: "#0f172a",
              borderRadius: "28px",
              padding: "clamp(24px, 4vw, 40px)",
              boxShadow: "0 28px 70px rgba(0, 0, 0, 0.28)",
            }}
          >
            <div style={{ marginBottom: "22px" }}>
              <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                PARTNERSHIP &amp; EVENT HOSTING DESK
              </span>
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 900, margin: "4px 0 6px" }}>
                Host an Event With Us / Become a Partner
              </h3>
              <p style={{ fontSize: "13.5px", color: "#64748b", margin: 0 }}>
                Submit your institutional, corporate, mentor, incubation, or investment collaboration request below.
              </p>
            </div>

            {submittedForm ? (
              <div style={{ padding: "28px", borderRadius: "18px", background: "#ecfdf5", border: "1.5px solid #a7f3d0", textAlign: "center", color: "#065f46" }}>
                <strong style={{ fontSize: "18px", display: "block", marginBottom: "6px" }}>
                  Partnership Request Received!
                </strong>
                <span style={{ fontSize: "14px" }}>
                  Our collaboration team will reach out shortly to coordinate your initiative.
                </span>
              </div>
            ) : (
              <form onSubmit={handleHostFormSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {formError && (
                  <div style={{ padding: "12px 14px", borderRadius: "10px", background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", fontSize: "13px", fontWeight: 700 }}>
                    {formError}
                  </div>
                )}

                <div className="admin-studio-grid-2">
                  <div>
                    <label className="admin-studio-label">Your Full Name / Organization *</label>
                    <input type="text" required className="admin-studio-input" placeholder="Name or Institution / Company" value={partnerName} onChange={(e) => setPartnerName(e.target.value)} />
                  </div>
                  <div>
                    <label className="admin-studio-label">Official Email Address *</label>
                    <input type="email" required className="admin-studio-input" placeholder="you@organization.com" value={partnerEmail} onChange={(e) => setPartnerEmail(e.target.value)} />
                  </div>
                  <div>
                    <label className="admin-studio-label">Phone / WhatsApp Contact *</label>
                    <input type="tel" required className="admin-studio-input" placeholder="+91 00000 00000" value={partnerPhone} onChange={(e) => setPartnerPhone(e.target.value)} />
                  </div>
                  <div>
                    <label className="admin-studio-label">Collaboration Pathway *</label>
                    <CustomSelect
                      compact
                      value={partnerCategory}
                      options={[
                        { value: "Host an Event With Us", label: "Host an Event With Us" },
                        ...PARTNER_CATEGORIES.map((p) => ({ value: p.title, label: p.title })),
                      ]}
                      onChange={setPartnerCategory}
                    />
                  </div>
                </div>

                <div>
                  <label className="admin-studio-label">Collaboration Proposal / Event Details</label>
                  <textarea
                    rows={3}
                    className="admin-studio-textarea"
                    placeholder="Share your campus, company, mentorship, or event hosting vision..."
                    value={partnerNotes}
                    onChange={(e) => setPartnerNotes(e.target.value)}
                  />
                </div>

                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="submit"
                    disabled={submittingForm}
                    className="btn-primary"
                    style={{ flex: 1, minWidth: "220px", justifyContent: "center", padding: "15px", borderRadius: "12px" }}
                  >
                    {submittingForm ? "Sending Inquiry..." : "Submit Partnership Request →"}
                  </button>
                  <Link href="/contact" className="btn-outline" style={{ padding: "14px 20px", textDecoration: "none" }}>
                    Contact Desk ↗
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ── RESPONSIVE 2-COLUMN PARTNER POP-UP MODAL ── */}
      {activePartnerModal && (
        <div
          onClick={() => setActivePartnerModal(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(11, 15, 25, 0.78)",
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-animate-in"
            style={{
              background: "#ffffff",
              borderRadius: "28px",
              border: "1.5px solid rgba(124, 58, 237, 0.25)",
              maxWidth: "900px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "clamp(22px, 4vw, 34px)",
              boxShadow: "0 30px 80px rgba(15, 23, 42, 0.36)",
              position: "relative",
            }}
          >
            {/* Top-Right Clearly Visible Close (X) Button */}
            <button
              type="button"
              onClick={() => setActivePartnerModal(null)}
              aria-label="Close partner popup"
              style={{
                position: "absolute",
                top: "18px",
                right: "18px",
                width: "38px",
                height: "38px",
                borderRadius: "50%",
                border: "1.5px solid #cbd5e1",
                background: "#f8fafc",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "16px",
                fontWeight: 900,
                cursor: "pointer",
              }}
            >
              ✕
            </button>

            <div style={{ paddingRight: "44px", marginBottom: "22px" }}>
              <span
                style={{
                  display: "inline-block",
                  fontSize: "11px",
                  fontWeight: 800,
                  padding: "4px 12px",
                  borderRadius: "999px",
                  background: "rgba(124, 58, 237, 0.1)",
                  color: "#7C3AED",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  marginBottom: "6px",
                }}
              >
                PARTNER COLLABORATION DETAILS
              </span>
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(22px, 3vw, 28px)", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                {activePartnerModal.title}
                {activePartnerModal.subtitle ? ` (${activePartnerModal.subtitle})` : ""}
              </h3>
              <p style={{ margin: "6px 0 0", fontSize: "14px", color: "#475569", lineHeight: 1.55 }}>
                {activePartnerModal.summary}
              </p>
            </div>

            {/* Side-by-Side on Desktop, Vertically Stacked on Mobile */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px", marginBottom: "26px" }}>
              {/* LEFT SIDE */}
              <div style={{ padding: "20px", borderRadius: "18px", background: "#f8fafc", border: "1.5px solid #e2e8f0" }}>
                <div style={{ fontSize: "11.5px", fontWeight: 900, color: "#2563EB", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "12px" }}>
                  {activePartnerModal.leftHeading}
                </div>
                <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "13.5px", color: "#334155", lineHeight: 1.55 }}>
                  {activePartnerModal.expectations.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* RIGHT SIDE */}
              <div style={{ padding: "20px", borderRadius: "18px", background: "#faf5ff", border: "1.5px solid #e9d5ff" }}>
                <div style={{ fontSize: "11.5px", fontWeight: 900, color: "#9333EA", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "12px" }}>
                  {activePartnerModal.rightHeading}
                </div>
                <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "13.5px", color: "#334155", lineHeight: 1.55 }}>
                  {activePartnerModal.benefits.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Bottom Center Slogan + Quick CTA */}
            <div
              style={{
                textAlign: "center",
                padding: "20px 18px",
                borderRadius: "18px",
                background: "linear-gradient(135deg, #1d0f3a 0%, #3b0764 100%)",
                color: "#ffffff",
              }}
            >
              <div style={{ fontSize: "12px", fontWeight: 800, letterSpacing: "1px", color: "#f9a8d4", marginBottom: "4px" }}>
                TOGETHER, LET&apos;S EMPOWER INNOVATORS
              </div>
              <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "17px", fontWeight: 900, marginBottom: "4px" }}>
                BUILD SOLUTIONS. CREATE IMPACT. SHAPE THE FUTURE.
              </div>
              <div style={{ fontSize: "13px", color: "#cbd5e1", marginBottom: "14px" }}>
                UGHAM — Where Evolution Starts
              </div>
              <button
                type="button"
                onClick={() => scrollToHostForm(activePartnerModal.title)}
                style={{
                  padding: "10px 22px",
                  borderRadius: "10px",
                  background: "#ffffff",
                  color: "#7C3AED",
                  border: "none",
                  fontSize: "13px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Apply as {activePartnerModal.title} →
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
