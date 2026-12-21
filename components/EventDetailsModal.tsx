"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { EventEditionRecord } from "@/lib/editions";

export type DetailsEventKey = string;

interface RoundInfo {
  num: string;
  shortDate?: string;
  tag: string;
  title: string;
  summary: string;
  mode: string;
  selection: string;
  rewardNote: string;
  checklistTitle: string;
  checklist: string[];
  scheduleNote?: string;
  venueNote?: string;
}

export type ModalSectionId =
  | "overview"
  | "how-it-works"
  | "rounds"
  | "categories"
  | "criteria"
  | "prizes"
  | "timeline"
  | "contact";

interface EventDetailsModalProps {
  eventKey: DetailsEventKey | null;
  initialSection?: ModalSectionId | null;
  customEdition?: EventEditionRecord | null;
  liveFeeAmount?: number;
  livePricingMode?: "per_member" | "flat_team";
  onClose: () => void;
  onProceedToRegister: (slug: DetailsEventKey, domainOverride?: string) => void;
}

const SECTION_MENU: Array<{ id: ModalSectionId; num: string; label: string }> = [
  { id: "overview", num: "01", label: "About & Highlights" },
  { id: "how-it-works", num: "02", label: "How It Works" },
  { id: "rounds", num: "03", label: "3-Round Structure" },
  { id: "categories", num: "04", label: "Categories & Scope" },
  { id: "criteria", num: "05", label: "Evaluation Criteria" },
  { id: "prizes", num: "06", label: "Prizes & Why Join" },
  { id: "timeline", num: "07", label: "Timeline & Entry" },
  { id: "contact", num: "08", label: "Partners & Contact" },
];

const SHEPITCH_HIGHLIGHTS = [
  "National-Level Women's Competition",
  "Open to Women Students",
  "2 Pitch Categories",
  "3 Rounds of Competition",
  "500+ Expected Women Participants",
  "20+ Industry Experts",
  "₹60,000 Total Prize Pool",
];

const HACKPICK_HIGHLIGHTS = [
  "National-Level Hackathon",
  "3 Rounds of Innovation",
  "299Rs Reg Fee for per Team",
  "25+ Industry Partner for Intern & problem statement",
  "6 Domain of problem statement",
  "Cash Prizes Worth ₹1,00,000",
  "Stipend-Based Internship Opportunities for Winner Teams",
  "Guarantee Project Internship for all 230 finalists",
];

const SHEPITCH_HOW_IT_WORKS = [
  { step: "01", title: "Register Your Team", desc: "Register for ShePitch and select your preferred category: Business Pitch or Innovation Pitch." },
  { step: "02", title: "Choose Your Idea or Project", desc: "Identify a business opportunity or an innovation that addresses a real-world challenge." },
  { step: "03", title: "Submit Your Pitch", desc: "Prepare your presentation using the official PPT template provided by the organisers and submit it online." },
  { step: "04", title: "Develop Your Concept", desc: "Shortlisted teams develop their business concepts or detailed innovation prototypes and submit a video presentation." },
  { step: "05", title: "Prepare for the Grand Finale", desc: "Selected finalist teams prepare their final presentations, business models, or working prototypes." },
  { step: "06", title: "Present, Compete & Win", desc: "Showcase your ideas before the jury, industry experts, and mentors at the offline Grand Finale." },
];

const HACKPICK_HOW_IT_WORKS = [
  { step: "01", title: "Register Your Team", desc: "Register for HACKPICK and get ready to participate in the national-level competition." },
  { step: "02", title: "Choose Your Problem Statement", desc: "Explore the industry problem statements and select one challenge your team wants to solve." },
  { step: "03", title: "Submit Your Solution", desc: "Develop your proposed solution and submit it using the official PPT template." },
  { step: "04", title: "Design Your Prototype", desc: "Shortlisted teams prepare a prototype design and video presentation." },
  { step: "05", title: "Build Your Working Prototype", desc: "Finalist teams develop functional prototypes and prepare for the offline Grand Finale." },
  { step: "06", title: "Present, Compete & Win", desc: "Demonstrate your innovation before the jury and compete for prizes and internship opportunities." },
];

const SHEPITCH_ROUNDS_BUSINESS: RoundInfo[] = [
  {
    num: "ROUND 01",
    tag: "Online Submission",
    title: "Idea / Business Concept Submission",
    summary: "The first round focuses on identifying promising business ideas. Prepare a presentation explaining your idea, its purpose, and its market potential.",
    mode: "Online Submission • Official PPT Template",
    selection: "Shortlisted teams advance to Round 2",
    rewardNote: "Automatic Participation Certificate for teams not selected to Round 2",
    checklistTitle: "Business Pitch — What You Need to Submit",
    checklist: [
      "Title",
      "Problem identification",
      "Business idea or startup concept",
      "Problem and market opportunity",
      "USP (Unique Selling Proposition)",
      "Target customers",
      "Business model and revenue approach",
      "Market potential and scalability",
    ],
  },
  {
    num: "ROUND 02",
    tag: "Online Evaluation",
    title: "Concept Development & Video Presentation",
    summary: "Shortlisted teams demonstrate development, revenue strategy, and customer feasibility via PPT, prototype design, and video presentation.",
    mode: "Online • PPT + Prototype Design + Video Presentation",
    selection: "Top 100 teams in Business Pitch advance to the Offline Grand Finale",
    rewardNote: "Appreciation Certificate for teams not moved next",
    checklistTitle: "Business Pitch — What You Need to Submit",
    checklist: [
      "PPT: Detailed business model",
      "PPT: Product or service explanation",
      "PPT: Market and customer analysis",
      "PPT: Revenue generation strategy",
      "PPT: Business development and growth plan",
      "Video explaining business opportunity, solution & execution strategy",
      "Prototype design",
    ],
  },
  {
    num: "ROUND 03",
    tag: "Offline – Physical Grand Finale",
    title: "Final Pitch & Offline Grand Finale",
    summary: "Top 100 teams from each category (Top 200 Grand Finalists) present before the final jury panel, angel investors, and industry mentors.",
    mode: "Offline — Physical Presentation & Demonstration",
    selection: "Top 100 Business Pitch Teams (Top 200 Total Finalists)",
    rewardNote: "₹30,000 Business Pitch Pool + Top 15 Product Development Internships",
    checklistTitle: "Business Pitch — Final Presentation",
    checklist: [
      "Present the business idea and opportunity",
      "Explain the business model and revenue strategy",
      "Demonstrate the product or service",
      "Explain market potential and scalability",
      "Present the future growth strategy",
      "Participate in jury evaluation and Q&A",
    ],
    scheduleNote: "To be announced",
    venueNote: "To be announced to selected teams",
  },
];

const SHEPITCH_ROUNDS_INNOVATION: RoundInfo[] = [
  {
    num: "ROUND 01",
    tag: "Online Submission",
    title: "Idea / Innovation Concept Submission",
    summary: "Identify innovative engineering or technology-driven concepts and explain uniqueness, technical feasibility, and prototype direction.",
    mode: "Online Submission • Official PPT Template",
    selection: "Shortlisted teams advance to Round 2",
    rewardNote: "Automatic Participation Certificate for teams not selected to Round 2",
    checklistTitle: "Innovation Pitch — What You Need to Submit",
    checklist: [
      "Project or innovation title",
      "About project",
      "Uniqueness of the project",
      "Technical feasibility",
      "Prototype design or development",
    ],
  },
  {
    num: "ROUND 02",
    tag: "Online Evaluation",
    title: "Concept Development & Video Presentation",
    summary: "Shortlisted teams submit prototype design alongside a video walkthrough and technical PPT covering structure, functionality, and implementation.",
    mode: "Online • Prototype Design + Video + Technical PPT",
    selection: "Top 100 teams in Innovation Pitch advance to the Offline Grand Finale",
    rewardNote: "Appreciation Certificate for teams not moved next",
    checklistTitle: "Innovation Pitch — What You Need to Submit",
    checklist: [
      "Prototype design",
      "Video explaining problem, innovation, design & implementation",
      "PPT: Explanation of the proposed solution",
      "PPT: Prototype structure and functionality",
      "PPT: Technical implementation approach",
    ],
  },
  {
    num: "ROUND 03",
    tag: "Offline – Physical Grand Finale",
    title: "Final Pitch & Offline Grand Finale",
    summary: "Top 100 teams in Innovation Pitch showcase prototypes/working models before industry experts and jury members.",
    mode: "Offline — Physical Presentation & Demonstration",
    selection: "Top 100 Innovation Pitch Teams (Top 200 Total Finalists)",
    rewardNote: "₹30,000 Innovation Pitch Pool + Top 15 Product Development Internships",
    checklistTitle: "Innovation Pitch — Final Presentation",
    checklist: [
      "Present the selected problem statement",
      "Demonstrate the proposed innovation",
      "Showcase prototype or working model (where applicable)",
      "Explain technical implementation",
      "Demonstrate practical applications and impact",
      "Participate in jury evaluation and Q&A",
    ],
    scheduleNote: "To be announced",
    venueNote: "To be announced to selected teams",
  },
];

const HACKPICK_ROUNDS: RoundInfo[] = [
  {
    num: "ROUND 01",
    shortDate: "Jan 22",
    tag: "Problem Selection & PPT",
    title: "Problem Statement Selection & Online Solution Submission",
    summary: "Select one industry-related challenge from the organisers, analyse its bottlenecks, and craft a practical solution using the official PPT template.",
    mode: "Online PPT Submission",
    selection: "Best solution teams advance to Round 2",
    rewardNote: "Official PPT Template & Participation Recognition",
    checklistTitle: "What You Need To Do",
    checklist: [
      "Explore the available industry problem statements",
      "Select one problem statement",
      "Analyse the problem and identify its challenges",
      "Develop an innovative and practical solution",
      "Prepare solution using the official PPT template",
      "Submit the completed presentation online",
    ],
    scheduleNote: "Jan 22 – Jan 25, 2027 • Results: Jan 30, 2027",
  },
  {
    num: "ROUND 02",
    shortDate: "Feb 01",
    tag: "Prototype & Video",
    title: "Prototype Design & Video Presentation",
    summary: "Transform Round 1 proposals into detailed prototype architecture with a technical video walkthrough explaining design and implementation.",
    mode: "Online Submission • Prototype Design & Video Presentation",
    selection: "Top 250 teams advance to the Offline Grand Finale",
    rewardNote: "Team of Excellence & Project Internship Eligibility for Top 230 Finalists",
    checklistTitle: "What You Need To Submit",
    checklist: [
      "Detailed prototype design",
      "Explanation of the prototype structure and functionality",
      "Video explaining problem, solution, design & implementation approach (Drive link open to view)",
      "Online submission of both prototype design PPT and video presentation",
    ],
    scheduleNote: "Feb 01 – Feb 10, 2027 • Results: Feb 12, 2027",
  },
  {
    num: "ROUND 03",
    shortDate: "Feb 27",
    tag: "Offline Grand Finale",
    title: "Working Prototype Development & Offline Grand Finale",
    summary: "The Top 250 finalist teams build functional working prototypes and present live demonstrations and technical Q&A at the Offline Grand Finale.",
    mode: "Offline – Physical Prototype Demonstration & Presentation",
    selection: "Top 250 Grand Finalists Compete for Top 3, Women's Only Top 3, Top 15 & Top 230 Team of Excellence",
    rewardNote: "₹1,00,000 Cash Prize Pool + Stipend, Product & Guaranteed Project Internships",
    checklistTitle: "What You Need To Do",
    checklist: [
      "Develop a working prototype based on your submitted design",
      "Demonstrate the functionality of your prototype",
      "Explain the problem statement and proposed solution",
      "Present technical implementation and real-world applications",
      "Participate in the final jury evaluation and Q&A session",
    ],
    scheduleNote: "Grand Finale Date: Feb 27, 2027",
    venueNote: "To be announced to selected Top 250 teams",
  },
];

const DEFAULT_PARTNER_LOGOS = [
  { role: "Organised By", name: "UGHAM Innovation", logoUrl: "/assets/img/u-logo.png" },
  { role: "Ecosystem Partner", name: "Altruisty Innovation", logoUrl: "/assets/img/partner-altruisty.png" },
  { role: "Campus Partner", name: "CampusX", logoUrl: "/assets/img/partner-campusx.png" },
  { role: "Tech Partner", name: "SecLance", logoUrl: "/assets/img/partner-seclance.png" },
  { role: "Community Partner", name: "Shortfundly", logoUrl: "/assets/img/partner-shortfundly.png" },
  { role: "Network Partner", name: "AFOP", logoUrl: "/assets/img/partner-afop.png" },
  { role: "Innovation Partner", name: "Dechta", logoUrl: "/assets/img/partner-dechta.png" },
];

const DEFAULT_PAST_GALLERY = [
  { src: "/assets/img/event-1.jpg", stamp: "UGHAM • ARCHIVE 01", caption: "Pitch Finale Stage & Jury Evaluation" },
  { src: "/assets/img/event-2.jpg", stamp: "UGHAM • ARCHIVE 02", caption: "Finalist Prototype Presentations" },
  { src: "/assets/img/final_photo_1.jpg", stamp: "FINALISTS • STAMPED", caption: "Student Innovators & Cohort Showcase" },
  { src: "/assets/img/workshop-1.jpg", stamp: "MENTORSHIP • STAMPED", caption: "Industry Mentors & Hands-on Review" },
];

function splitShortDateBadge(shortDate?: string): { month: string; day: string } | null {
  if (!shortDate) return null;
  const cleaned = shortDate.trim();
  const match = cleaned.match(/^([A-Za-z]{3,})\s+(\d{1,2})/);
  if (match) {
    return { month: match[1].slice(0, 3).toUpperCase(), day: match[2].padStart(2, "0") };
  }
  const numMonthFirst = cleaned.match(/^(\d{1,2})\s+([A-Za-z]{3,})/);
  if (numMonthFirst) {
    return { month: numMonthFirst[2].slice(0, 3).toUpperCase(), day: numMonthFirst[1].padStart(2, "0") };
  }
  return null;
}

const SHEPITCH_WHY = [
  { title: "Women Empowerment", desc: "Encourage women students to showcase their talents, ideas, and entrepreneurial capabilities." },
  { title: "Entrepreneurship Development", desc: "Learn how to transform business ideas into potential startup opportunities." },
  { title: "Innovation & Creativity", desc: "Explore new possibilities and develop innovative solutions to real-world challenges." },
  { title: "Industry Mentorship", desc: "Interact with 20+ industry experts, mentors, and professionals." },
  { title: "Networking Opportunities", desc: "Connect with aspiring entrepreneurs, innovators, colleges, and industry leaders." },
  { title: "Career Opportunities", desc: "Gain exposure to internship opportunities, product development, and professional networks." },
  { title: "Recognition & Rewards", desc: "Get recognised for your creativity, entrepreneurial thinking, and innovation." },
];

const HACKPICK_WHY = [
  { title: "Innovation & Creativity", desc: "Explore challenges and develop original solutions using creativity and technical knowledge." },
  { title: "Hands-on Experience", desc: "Move beyond theoretical knowledge and gain practical experience through prototype development." },
  { title: "Industry Exposure", desc: "Showcase your work before an evaluation panel and gain exposure to industry-oriented challenges." },
  { title: "Recognition & Rewards", desc: "Compete for ₹1,00,000 in cash prizes, dedicated Women's Only awards, and national recognition." },
  { title: "Career Opportunities", desc: "Unlock stipend-based internships (Top 3), Product Development (Top 15 & Top 3 Women's) & Project Internships (Top 230)." },
];

const SHEPITCH_TIMELINE = [
  { activity: "Registration Opens", schedule: "To be announced" },
  { activity: "Registration Closes", schedule: "To be announced" },
  { activity: "Round 1 – Start", schedule: "To be announced" },
  { activity: "Round 1 – End", schedule: "To be announced" },
  { activity: "Round 1 Results", schedule: "To be announced" },
  { activity: "Round 2 – Start", schedule: "To be announced" },
  { activity: "Round 2 – End", schedule: "To be announced" },
  { activity: "Round 2 Results", schedule: "To be announced" },
  { activity: "Top 200 Finalists Announcement", schedule: "To be announced" },
  { activity: "Offline Grand Finale", schedule: "To be announced" },
];

const HACKPICK_TIMELINE = [
  { activity: "Registration Opens", schedule: "Dec 8, 2026" },
  { activity: "Registration Closes", schedule: "Jan 15, 2027" },
  { activity: "Round 1 Start", schedule: "Jan 22, 2027" },
  { activity: "Round 1 End", schedule: "Jan 25, 2027" },
  { activity: "Round 1 Results", schedule: "Jan 30, 2027" },
  { activity: "Round 2 Start", schedule: "Feb 01, 2027" },
  { activity: "Round 2 End", schedule: "Feb 10, 2027" },
  { activity: "Round 2 Results", schedule: "Feb 12, 2027" },
  { activity: "Grand Finale", schedule: "Feb 27, 2027" },
];

const HACKPICK_CATEGORIES = [
  { name: "AI & ML", desc: "Autonomous intelligence, NLP, computer vision & ML workflows" },
  { name: "Cloud Computing", desc: "Distributed cloud infrastructure, serverless & scalable deployment" },
  { name: "FinTech", desc: "Digital payments, financial risk models & inclusion solutions" },
  { name: "SAAS", desc: "Enterprise workflow automation, B2B platforms & developer tools" },
  { name: "Cybersecurity", desc: "Security monitoring, zero-trust architecture & threat mitigation" },
  { name: "Open Innovation", desc: "Cross-domain hardware, AgriTech, IoT & social impact engineering" },
];

export default function EventDetailsModal({
  eventKey,
  initialSection,
  customEdition,
  liveFeeAmount,
  livePricingMode,
  onClose,
  onProceedToRegister,
}: EventDetailsModalProps) {
  const [activeSection, setActiveSection] = useState<ModalSectionId>(initialSection || "overview");
  const [focusedRoundIdx, setFocusedRoundIdx] = useState<number | null>(null);
  const [shepitchTrackView, setShepitchTrackView] = useState<"business" | "innovation">("business");
  const [selectedPsCategory, setSelectedPsCategory] = useState<string | null>(null);
  const [scrollDirection, setScrollDirection] = useState<"down" | "up">("down");
  const modalShellRef = useRef<HTMLDivElement | null>(null);
  const contentCanvasRef = useRef<HTMLDivElement | null>(null);
  const railRefs = useRef<Array<HTMLDivElement | null>>([]);
  const arrowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const targetProgressRef = useRef<number[]>([]);
  const currentProgressRef = useRef<number[]>([]);
  const lastScrollTopRef = useRef<number>(0);

  const getActiveScroller = useCallback(() => {
    const canvas = contentCanvasRef.current;
    if (canvas && canvas.scrollHeight > canvas.clientHeight + 2) {
      return canvas;
    }
    return modalShellRef.current || canvas;
  }, []);

  const computeRailTargets = useCallback(() => {
    const scroller = getActiveScroller();
    if (!scroller) return;
    const st = scroller.scrollTop;
    const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
    if (st <= 2) {
      targetProgressRef.current = railRefs.current.map(() => 0);
      return;
    }
    const cRect = scroller.getBoundingClientRect();
    const scrollRatio = Math.min(1, Math.max(0, st / Math.min(maxScroll, 1400)));
    const focusY = cRect.top + cRect.height * (0.25 + scrollRatio * 0.58);
    targetProgressRef.current = railRefs.current.map((el) => {
      if (!el) return 0;
      if (st >= maxScroll - 8) return 1;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - 26);
      const raw = (focusY - r.top) / span;
      return Math.min(1, Math.max(0, raw));
    });
  }, [getActiveScroller]);

  const updateScrollArrows = useCallback(() => {
    const scroller = getActiveScroller();
    if (!scroller) return;
    const st = scroller.scrollTop;
    if (st < lastScrollTopRef.current - 1) {
      setScrollDirection("up");
    } else if (st > lastScrollTopRef.current + 1) {
      setScrollDirection("down");
    }
    lastScrollTopRef.current = st;

    if (st <= 2) {
      setScrollDirection("down");
    }
    computeRailTargets();
  }, [computeRailTargets, getActiveScroller]);

  useEffect(() => {
    setActiveSection(initialSection || "overview");
    setFocusedRoundIdx(null);
    setShepitchTrackView("business");
    setSelectedPsCategory(null);
    targetProgressRef.current = [];
    currentProgressRef.current = [];
    setScrollDirection("down");
    lastScrollTopRef.current = 0;
  }, [eventKey, initialSection]);

  useEffect(() => {
    railRefs.current = [];
    arrowRefs.current = [];
    targetProgressRef.current = [];
    currentProgressRef.current = [];
    setScrollDirection("down");
    lastScrollTopRef.current = 0;
    if (contentCanvasRef.current) {
      contentCanvasRef.current.scrollTop = 0;
    }
    if (modalShellRef.current) {
      modalShellRef.current.scrollTop = 0;
    }
  }, [shepitchTrackView, focusedRoundIdx, activeSection]);

  useEffect(() => {
    if (!eventKey || activeSection !== "rounds") return;
    let rafId = 0;
    const tick = () => {
      computeRailTargets();
      const targets = targetProgressRef.current;
      for (let i = 0; i < railRefs.current.length; i++) {
        const railEl = railRefs.current[i];
        const arrowEl = arrowRefs.current[i];
        if (!railEl || !arrowEl) continue;
        const target = targets[i] ?? 0;
        const curr = currentProgressRef.current[i] ?? 0;
        const next = curr + (target - curr) * 0.2;
        const settled = Math.abs(target - next) < 0.0015 ? target : next;
        currentProgressRef.current[i] = settled;
        const travel = Math.max(0, railEl.clientHeight - 26);
        arrowEl.style.transform = `translate3d(-50%, ${(settled * travel).toFixed(2)}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [eventKey, activeSection, shepitchTrackView, focusedRoundIdx, computeRailTargets]);

  if (!eventKey) return null;

  const isCustomBuilt = Boolean(
    customEdition &&
      ((eventKey !== "shepitch_chennai" && eventKey !== "hackpick") ||
        (customEdition.metadata && Object.keys(customEdition.metadata).length > 0))
  );
  const isSp = customEdition ? customEdition.series.includes("shepitch") : eventKey.includes("shepitch");
  const meta = customEdition?.metadata;

  const accentGrad = isSp
    ? "linear-gradient(135deg, #EC4899 0%, #7C3AED 100%)"
    : "linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)";
  const accentHex = isSp ? "#9333EA" : "#2563EB";
  const softTint = isSp ? "rgba(192, 38, 211, 0.08)" : "rgba(37, 99, 235, 0.08)";
  const effectiveFee = customEdition?.feeAmount ?? liveFeeAmount ?? (isSp ? 99 : 299);
  const effectivePricingMode = customEdition?.pricingMode ?? livePricingMode ?? (isSp ? "per_member" : "flat_team");
  const feeDisplay = `₹${effectiveFee} / ${effectivePricingMode === "flat_team" ? "Team" : "Student"}`;

  const customMappedRounds: RoundInfo[] =
    customEdition && Array.isArray(customEdition.rounds) && customEdition.rounds.length > 0
      ? customEdition.rounds.map((r, idx) => ({
          num: `ROUND 0${r.roundNumber || idx + 1}`,
          shortDate: r.shortDate || undefined,
          tag: r.mode || `Stage 0${r.roundNumber || idx + 1}`,
          title: r.title,
          summary: r.description,
          mode: r.mode || "Competition Stage",
          selection: r.selection || "Shortlisted teams advance to the next stage",
          rewardNote: r.certificateNote || "Official UGHAM Certification",
          checklistTitle: "Submission & Deliverables",
          checklist: r.checklist && r.checklist.length > 0 ? r.checklist : [r.description],
          scheduleNote: r.shortDate ? `Date: ${r.shortDate}` : undefined,
        }))
      : [];

  const currentRounds: RoundInfo[] = isCustomBuilt && customMappedRounds.length > 0
    ? customMappedRounds
    : isSp
    ? shepitchTrackView === "business"
      ? SHEPITCH_ROUNDS_BUSINESS
      : SHEPITCH_ROUNDS_INNOVATION
    : HACKPICK_ROUNDS;

  const displayedRounds =
    focusedRoundIdx === null ? currentRounds : [currentRounds[focusedRoundIdx]].filter(Boolean);

  const displayTitle = isCustomBuilt && customEdition
    ? customEdition.title
    : isSp
    ? "SHEPITCH CHENNAI EDITION - 2"
    : "HACKPICK Chennai Edition";

  const displaySubtitle = isCustomBuilt && customEdition
    ? customEdition.tagline
    : isSp
    ? "SHE DREAMS. SHE CREATES. SHE LEADS."
    : "IDEATE. DESIGN. BUILD. GET HIRED.";

  const displayBadge = isCustomBuilt && customEdition
    ? customEdition.badgeText
    : isSp
    ? "NATIONAL LEVEL WOMEN'S PITCHING COMPETITION"
    : "NATIONAL LEVEL INDUSTRY PROBLEM SOLVING HACKATHON";

  const displayLogo = isCustomBuilt && meta?.bannerImage
    ? meta.bannerImage
    : isSp
    ? "/assets/img/shepitch-logo-dummy.svg"
    : "/assets/img/hackpick-logo-dummy.svg";

  const partnerLogosToShow =
    meta?.partnersList && meta.partnersList.length > 0
      ? meta.partnersList
      : DEFAULT_PARTNER_LOGOS;

  const pastGalleryToShow =
    meta?.pastImages && meta.pastImages.length > 0
      ? meta.pastImages.map((src, i) => ({
          src,
          stamp: `${customEdition?.badgeText || "UGHAM"} • ARCHIVE 0${i + 1}`,
          caption: customEdition?.metadata?.pastHighlightsNote || "Event Highlight Moment",
        }))
      : DEFAULT_PAST_GALLERY;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(11, 15, 25, 0.76)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "14px",
      }}
      onClick={onClose}
    >
      <div
        ref={modalShellRef}
        onScroll={updateScrollArrows}
        className="modal-animate-in ed-modal-shell hide-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Sticky Floating Close Button (Zero-Footprint Corner Pin) */}
        <div className="ed-mobile-close-float-wrap">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="ed-mobile-close-float-btn"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Executive Hero Header (Desktop: Shown on Section 01 Tab; Mobile: Smoothly Scrolls With Content) */}
        <div
          className={`ed-exec-header ${activeSection !== "overview" ? "ed-exec-mobile-only" : ""}`}
          style={{
            background: isSp
              ? "linear-gradient(135deg, #1d0f3a 0%, #4c1d95 55%, #831843 100%)"
              : "linear-gradient(135deg, #0b1120 0%, #172554 65%, #1d4ed8 100%)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap", minWidth: 0 }}>
              <img
                src={displayLogo}
                alt="Event Logo"
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "15px",
                  objectFit: "cover",
                  border: "1.5px solid rgba(255,255,255,0.28)",
                  flexShrink: 0,
                }}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "5px" }}>
                  <span
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 800,
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: accentGrad,
                      color: "#ffffff",
                      letterSpacing: "0.6px",
                      textTransform: "uppercase",
                    }}
                  >
                    {displayBadge}
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "rgba(255,255,255,0.12)",
                      color: "#e2e8f0",
                    }}
                  >
                    {feeDisplay}
                  </span>
                  {meta?.calendarDate && (
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 800,
                        padding: "4px 10px",
                        borderRadius: "999px",
                        background: "rgba(16, 185, 129, 0.22)",
                        color: "#a7f3d0",
                      }}
                    >
                      📅 {meta.calendarDate}
                    </span>
                  )}
                </div>
                <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(21px, 3.2vw, 28px)", fontWeight: 900, margin: 0, color: "#ffffff", lineHeight: 1.15 }}>
                  {displayTitle}
                </h3>
                <p style={{ margin: "5px 0 0", fontSize: "12.5px", color: isSp ? "#f5d0fe" : "#bfdbfe", fontWeight: 800, letterSpacing: "0.7px" }}>
                  {displaySubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close event details"
              className="ed-hero-desktop-close"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          {/* Desktop Horizontal Fallback Hidden on Mobile */}
          <div className="ed-mobile-section-bar hide-scrollbar">
            {SECTION_MENU.map((sec, idx) => {
              const isAct = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`ed-mobile-sec-pill ${isAct ? "active" : ""}`}
                  style={{
                    animationDelay: `${idx * 75}ms`,
                    ...(isAct ? { background: accentGrad, borderColor: "transparent", color: "#ffffff" } : {}),
                  }}
                >
                  <span>{sec.num}</span>
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Compact Bar for Sections 02–08 */}
        {activeSection !== "overview" && (
          <div className="ed-compact-bar ed-desktop-only-bar">
            <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
              <span
                style={{
                  padding: "4px 9px",
                  borderRadius: "7px",
                  background: accentGrad,
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: 900,
                  flexShrink: 0,
                }}
              >
                {SECTION_MENU.find((s) => s.id === activeSection)?.num}
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {SECTION_MENU.find((s) => s.id === activeSection)?.label}
                </div>
                <div style={{ fontSize: "11px", fontWeight: 600, color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {displayTitle}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close event details"
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "9px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Desktop Split Body: Sidebar Section Selector + Content Stage */}
        <div className="ed-split-body">
          {/* Desktop Vertical Section Navigation */}
          <aside className="ed-desktop-sidebar" aria-label="Event Details Sections">
            <div style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: "8px", paddingLeft: "8px" }}>
              Select Section to View
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {SECTION_MENU.map((sec, idx) => {
                const isAct = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSection(sec.id)}
                    className={`ed-sidebar-btn ${isAct ? "active" : ""}`}
                    style={{
                      animationDelay: `${idx * 85}ms`,
                      ...(isAct
                        ? {
                            background: accentGrad,
                            color: "#ffffff",
                            borderColor: "transparent",
                            boxShadow: `0 8px 20px ${isSp ? "rgba(192,38,211,0.24)" : "rgba(37,99,235,0.24)"}`,
                          }
                        : {}),
                    }}
                  >
                    <span className="ed-sidebar-num" style={isAct ? { background: "rgba(255,255,255,0.22)", color: "#ffffff" } : undefined}>
                      {sec.num}
                    </span>
                    <span style={{ textAlign: "left", flex: 1 }}>{sec.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Sidebar Mini CTA Box */}
            <div
              style={{
                marginTop: "18px",
                padding: "14px",
                borderRadius: "14px",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
              }}
            >
              <div style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", marginBottom: "4px" }}>
                {isSp ? "Women Students Only" : "Team Registration"}
              </div>
              <div style={{ fontSize: "16px", fontWeight: 900, color: accentHex, marginBottom: "10px" }}>
                {feeDisplay}
              </div>
              <button
                type="button"
                onClick={() => onProceedToRegister(eventKey)}
                className="glacier-btn"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: accentGrad,
                  border: "none",
                  color: "#ffffff",
                  fontSize: "12.5px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Register Now →
              </button>
            </div>
          </aside>

          {/* Main Section Canvas */}
          <div
            ref={contentCanvasRef}
            onScroll={updateScrollArrows}
            className="ed-content-canvas hide-scrollbar"
          >
            {/* ── SECTION 01: ABOUT & QUICK HIGHLIGHTS ── */}
            <div className={`ed-tab-fade ed-section-pane ${activeSection === "overview" ? "is-active" : ""}`}>
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: accentHex, textTransform: "uppercase", letterSpacing: "0.7px" }}>
                    {isCustomBuilt && customEdition
                      ? `ABOUT ${customEdition.title.toUpperCase()}`
                      : isSp
                      ? "ABOUT SHEPITCH"
                      : "ABOUT HACKPICK"}
                  </span>
                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "4px 0 0" }}>
                    {isCustomBuilt && customEdition
                      ? customEdition.tagline
                      : isSp
                      ? "Empowering Women Entrepreneurs & Innovators"
                      : "Bridging Academic Knowledge & Real-World Industry Challenges"}
                  </h4>
                </div>

                {meta?.bannerImage && (
                  <div style={{ borderRadius: "16px", overflow: "hidden", border: "1px solid #e2e8f0", maxHeight: "220px" }}>
                    <img src={meta.bannerImage} alt={displayTitle} style={{ width: "100%", height: "210px", objectFit: "cover", display: "block" }} />
                  </div>
                )}

                <div style={{ padding: "20px", borderRadius: "18px", background: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", color: "#334155", lineHeight: 1.75, display: "flex", flexDirection: "column", gap: "12px" }}>
                  {isCustomBuilt && meta?.aboutText ? (
                    <p style={{ margin: 0, whiteSpace: "pre-line" }}>{meta.aboutText}</p>
                  ) : isCustomBuilt && customEdition ? (
                    <p style={{ margin: 0 }}>{customEdition.description}</p>
                  ) : isSp ? (
                    <>
                      <p style={{ margin: 0 }}>
                        ShePitch is an initiative by <strong>UGHAM</strong> designed to empower women students by providing a platform to demonstrate their entrepreneurial thinking, creativity, technical knowledge, and innovation capabilities.
                      </p>
                      <p style={{ margin: 0 }}>
                        The competition focuses on two important areas: <strong>Business Pitch</strong> (encouraging women to transform business ideas into viable business models and entrepreneurial ventures) and <strong>Innovation Pitch</strong> (encouraging women to develop creative ideas, innovative projects, and practical technology-driven solutions).
                      </p>
                    </>
                  ) : (
                    <>
                      <p style={{ margin: 0 }}>
                        HACKPICK is an innovation-driven event designed to bridge the gap between academic knowledge and real-world industry challenges.
                      </p>
                      <p style={{ margin: 0 }}>
                        The event provides students with an opportunity to work on practical problem statements, think critically, develop creative solutions, and demonstrate their technical abilities.
                      </p>
                      <p style={{ margin: 0 }}>
                        Unlike conventional competitions that focus only on presenting ideas, HACKPICK follows a structured approach that takes participants through problem identification, solution development, prototype designing, and working model implementation.
                      </p>
                      <p style={{ margin: 0 }}>
                        Our objective is to encourage students to move beyond theoretical knowledge and develop solutions that have practical applications and industry relevance.
                      </p>
                    </>
                  )}
                </div>

                <div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>
                    Quick Highlights
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                    {(meta?.quickHighlights && meta.quickHighlights.length > 0
                      ? meta.quickHighlights
                      : isSp
                      ? SHEPITCH_HIGHLIGHTS
                      : HACKPICK_HIGHLIGHTS
                    ).map((item, idx) => (
                      <div
                        key={item}
                        className="ed-stagger-item"
                        style={{
                          animationDelay: `${idx * 75}ms`,
                          padding: "12px 14px",
                          borderRadius: "12px",
                          background: "#ffffff",
                          border: "1.5px solid #e2e8f0",
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          fontSize: "13px",
                          fontWeight: 700,
                          color: "#0f172a",
                        }}
                      >
                        <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: accentHex, flexShrink: 0 }} />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            {/* ── SECTION 02: HOW COMPETITION WORKS ── */}
            <div className={`ed-tab-fade ed-section-pane ${activeSection === "how-it-works" ? "is-active" : ""}`}>
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: accentHex, textTransform: "uppercase", letterSpacing: "0.7px" }}>
                    END-TO-END PARTICIPANT JOURNEY
                  </span>
                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "4px 0 0" }}>
                    How {isCustomBuilt && customEdition ? customEdition.title : isSp ? "ShePitch" : "HACKPICK"} Works
                  </h4>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
                  {(meta?.howItWorks && meta.howItWorks.length > 0
                    ? meta.howItWorks
                    : isSp
                    ? SHEPITCH_HOW_IT_WORKS
                    : HACKPICK_HOW_IT_WORKS
                  ).map((step, idx) => (
                    <div
                      key={`${step.step}-${idx}`}
                      className="ed-stagger-item glacier-card"
                      style={{
                        animationDelay: `${idx * 85}ms`,
                        padding: "18px",
                        borderRadius: "16px",
                        background: "#f8fafc",
                        border: "1.5px solid #e2e8f0",
                        display: "flex",
                        flexDirection: "column",
                        gap: "8px",
                      }}
                    >
                      <span
                        style={{
                          alignSelf: "flex-start",
                          fontSize: "11px",
                          fontWeight: 900,
                          padding: "4px 10px",
                          borderRadius: "999px",
                          background: accentGrad,
                          color: "#ffffff",
                        }}
                      >
                        STEP {step.step}
                      </span>
                      <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "16px", color: "#0f172a" }}>
                        {step.title}
                      </strong>
                      <p style={{ margin: 0, fontSize: "13px", color: "#475569", lineHeight: 1.55 }}>
                        {step.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

            {/* ── SECTION 03: UNIQUE 3-ROUND COMPETITION STRUCTURE ── */}
            <div className={`ed-tab-fade ed-section-pane ${activeSection === "rounds" ? "is-active" : ""}`}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: accentHex, textTransform: "uppercase", letterSpacing: "0.7px" }}>
                      THREE-ROUND COMPETITION STRUCTURE
                    </span>
                    <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "4px 0 0" }}>
                      Interactive Stage Progression
                    </h4>
                  </div>

                  {/* Business vs Innovation Toggle for ShePitch */}
                  {isSp && (
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => setShepitchTrackView("business")}
                        className="glacier-btn"
                        style={{
                          padding: "8px 14px",
                          borderRadius: "10px",
                          border: shepitchTrackView === "business" ? "1.5px solid transparent" : "1.5px solid #cbd5e1",
                          background: shepitchTrackView === "business" ? accentGrad : "#ffffff",
                          color: shepitchTrackView === "business" ? "#ffffff" : "#334155",
                          fontSize: "12px",
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        Business Pitch
                      </button>
                      <button
                        type="button"
                        onClick={() => setShepitchTrackView("innovation")}
                        className="glacier-btn"
                        style={{
                          padding: "8px 14px",
                          borderRadius: "10px",
                          border: shepitchTrackView === "innovation" ? "1.5px solid transparent" : "1.5px solid #cbd5e1",
                          background: shepitchTrackView === "innovation" ? accentGrad : "#ffffff",
                          color: shepitchTrackView === "innovation" ? "#ffffff" : "#334155",
                          fontSize: "12px",
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        Innovation Pitch
                      </button>
                    </div>
                  )}
                </div>

                {/* Stage Filter Selector (All Rounds vs Individual Round Spotlight) */}
                <div className="ed-round-filter-bar">
                  <button
                    type="button"
                    onClick={() => setFocusedRoundIdx(null)}
                    className={`ed-round-step-pill ${focusedRoundIdx === null ? "focused" : ""}`}
                    style={
                      focusedRoundIdx === null
                        ? { background: "#0f172a", color: "#ffffff", borderColor: "#0f172a" }
                        : undefined
                    }
                  >
                    All {currentRounds.length} Rounds
                  </button>
                  {currentRounds.map((r, idx) => {
                    const active = focusedRoundIdx === idx;
                    return (
                      <button
                        key={r.num}
                        type="button"
                        onClick={() => setFocusedRoundIdx(idx)}
                        className={`ed-round-step-pill ${active ? "focused" : ""}`}
                        style={
                          active
                            ? { background: accentGrad, color: "#ffffff", borderColor: "transparent" }
                            : undefined
                        }
                      >
                        <span>{r.num}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Kinetic Sequential Animated Round Cards */}
                <div style={{ position: "relative", paddingLeft: "6px", marginTop: "6px" }}>
                  {displayedRounds.map((step, idx) => {
                    const actualIdx = focusedRoundIdx === null ? idx : focusedRoundIdx;
                    const isLast = idx === displayedRounds.length - 1;
                    const dateBadge = splitShortDateBadge(step.shortDate);
                    const cardBaseDelay = idx * 240;
                    return (
                      <div
                        key={`${eventKey}-${shepitchTrackView}-${step.num}-${focusedRoundIdx ?? "all"}`}
                        className="ed-round-card"
                        style={{
                          animationDelay: `${cardBaseDelay}ms`,
                          position: "relative",
                          paddingLeft: "60px",
                          paddingBottom: isLast ? "0" : "26px",
                        }}
                      >
                        {!isLast && (
                          <div
                            ref={(el) => {
                              railRefs.current[idx] = el;
                            }}
                            className="ed-round-rail"
                            aria-hidden="true"
                          >
                            <div
                              ref={(el) => {
                                arrowRefs.current[idx] = el;
                              }}
                              className="ed-round-moving-arrow"
                              style={{
                                background: accentGrad,
                                transform: "translate3d(-50%, 0px, 0)",
                              }}
                            >
                              <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                style={{
                                  transform: `rotate(${scrollDirection === "up" ? 180 : 0}deg)`,
                                  transition: "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)",
                                }}
                              >
                                <polyline points="6 9 12 15 18 9"></polyline>
                              </svg>
                            </div>
                          </div>
                        )}

                        {/* Orbital Animated Stage Marker (Month Short Name + Day OR Round Number) */}
                        <div
                          className="ed-round-orb"
                          style={{
                            background: accentGrad,
                            boxShadow: `0 0 0 6px ${softTint}`,
                          }}
                        >
                          {dateBadge ? (
                            <>
                              <span style={{ fontSize: "9.5px", fontWeight: 800, letterSpacing: "0.7px", opacity: 0.92 }}>
                                {dateBadge.month}
                              </span>
                              <span style={{ fontSize: "15px", fontWeight: 900, marginTop: "1px" }}>
                                {dateBadge.day}
                              </span>
                            </>
                          ) : (
                            <span>0{actualIdx + 1}</span>
                          )}
                        </div>

                        {/* Creative Top-Accent Round Card with Slow Line-by-Line Reveal */}
                        <div
                          className="ed-round-surface"
                          style={{
                            background: "#ffffff",
                            borderColor: "#e2e8f0",
                            boxShadow: "0 12px 30px rgba(15, 23, 42, 0.05)",
                            position: "relative",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              position: "absolute",
                              top: 0,
                              left: 0,
                              right: 0,
                              height: "3px",
                              background: accentGrad,
                            }}
                          />

                          <div
                            className="ed-stagger-item"
                            style={{
                              animationDelay: `${cardBaseDelay + 90}ms`,
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              flexWrap: "wrap",
                              gap: "8px",
                              marginBottom: "8px",
                            }}
                          >
                            <div>
                              <span style={{ fontSize: "11px", fontWeight: 900, color: accentHex, letterSpacing: "0.7px", textTransform: "uppercase" }}>
                                {step.num} • {step.tag}
                              </span>
                              <h5 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "17.5px", fontWeight: 900, color: "#0f172a", margin: "4px 0 0" }}>
                                {step.title}
                              </h5>
                            </div>
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 800,
                                padding: "4px 10px",
                                borderRadius: "999px",
                                background: softTint,
                                color: accentHex,
                              }}
                            >
                              {step.mode}
                            </span>
                          </div>

                          <p
                            className="ed-stagger-item"
                            style={{
                              animationDelay: `${cardBaseDelay + 190}ms`,
                              fontSize: "13.5px",
                              color: "#475569",
                              margin: "0 0 14px",
                              lineHeight: 1.65,
                            }}
                          >
                            {step.summary}
                          </p>

                          <div
                            className="ed-stagger-item"
                            style={{
                              animationDelay: `${cardBaseDelay + 280}ms`,
                              background: "#f8fafc",
                              borderRadius: "14px",
                              border: "1px solid #e2e8f0",
                              padding: "14px 16px",
                              marginBottom: "14px",
                            }}
                          >
                            <div
                              className="ed-stagger-item"
                              style={{
                                animationDelay: `${cardBaseDelay + 330}ms`,
                                fontSize: "11.5px",
                                fontWeight: 800,
                                color: "#0f172a",
                                textTransform: "uppercase",
                                letterSpacing: "0.4px",
                                marginBottom: "10px",
                              }}
                            >
                              {step.checklistTitle}
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "8px 14px" }}>
                              {step.checklist.map((item, cIdx) => (
                                <div
                                  key={item}
                                  className="ed-stagger-item"
                                  style={{
                                    animationDelay: `${cardBaseDelay + 380 + cIdx * 75}ms`,
                                    display: "flex",
                                    alignItems: "flex-start",
                                    gap: "8px",
                                    fontSize: "12.5px",
                                    color: "#334155",
                                    lineHeight: 1.45,
                                  }}
                                >
                                  <span
                                    style={{
                                      width: "16px",
                                      height: "16px",
                                      borderRadius: "50%",
                                      background: softTint,
                                      color: accentHex,
                                      display: "inline-flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      flexShrink: 0,
                                      marginTop: "1px",
                                      fontSize: "10px",
                                      fontWeight: 900,
                                    }}
                                  >
                                    ✓
                                  </span>
                                  <span>{item}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div
                            className="ed-stagger-item"
                            style={{
                              animationDelay: `${cardBaseDelay + 420 + step.checklist.length * 70}ms`,
                              display: "flex",
                              flexWrap: "wrap",
                              gap: "8px",
                            }}
                          >
                            <span style={{ fontSize: "11.5px", fontWeight: 800, color: "#059669", background: "rgba(16,185,129,0.1)", padding: "5px 10px", borderRadius: "8px" }}>
                              ★ Selection: {step.selection}
                            </span>
                            <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#475569", background: "#f1f5f9", padding: "5px 10px", borderRadius: "8px" }}>
                              {step.rewardNote}
                            </span>
                            {step.scheduleNote && (
                              <span style={{ fontSize: "11.5px", fontWeight: 800, color: accentHex, background: softTint, padding: "5px 10px", borderRadius: "8px" }}>
                                {step.scheduleNote}
                              </span>
                            )}
                            {step.venueNote && (
                              <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#0f172a", background: "#f8fafc", border: "1px solid #cbd5e1", padding: "5px 10px", borderRadius: "8px" }}>
                                Venue: {step.venueNote}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            {/* ── SECTION 04: CATEGORIES & TRACK SCOPE ── */}
            <div className={`ed-tab-fade ed-section-pane ${activeSection === "categories" ? "is-active" : ""}`}>
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: accentHex, textTransform: "uppercase", letterSpacing: "0.7px" }}>
                    {isCustomBuilt ? "CATEGORIES & DOMAINS" : isSp ? "COMPETITION PITCH TRACKS" : "INDUSTRY TRACKS & DOMAINS"}
                  </span>
                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "4px 0 0" }}>
                    {isCustomBuilt ? `${displayTitle} Tracks & Scope` : isSp ? "Two Pitch Categories (Business & Innovation)" : "Problem Statement Categories"}
                  </h4>
                </div>

                {isCustomBuilt && customEdition && isSp ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    {customEdition.tracks && customEdition.tracks.length > 0 && (
                      <div style={{ padding: "18px", borderRadius: "16px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                        <strong style={{ fontSize: "13px", color: "#0f172a", display: "block", marginBottom: "10px" }}>Event Tracks &amp; Categories</strong>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                          {customEdition.tracks.map((tr) => (
                            <span key={tr} style={{ fontSize: "12.5px", fontWeight: 800, padding: "6px 12px", borderRadius: "10px", background: "#ffffff", border: "1.5px solid #cbd5e1", color: accentHex }}>
                              {tr}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <div style={{ padding: "18px", borderRadius: "16px", background: "#ffffff", border: "1px solid #e2e8f0" }}>
                      <strong style={{ fontSize: "13px", color: "#0f172a", display: "block", marginBottom: "10px" }}>
                        {meta?.requireDomain === false ? "Open Innovation Scope (No Fixed Domain Required)" : "Eligible Problem Domains"}
                      </strong>
                      {meta?.requireDomain !== false && customEdition.domains.length > 0 ? (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                          {customEdition.domains.map((dom) => (
                            <span key={dom} style={{ fontSize: "12px", fontWeight: 700, padding: "5px 11px", borderRadius: "8px", background: softTint, color: "#0f172a" }}>
                              {dom}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p style={{ margin: 0, fontSize: "13px", color: "#475569" }}>
                          Participants may submit innovative prototypes or solutions across any domain or interdisciplinary focus area.
                        </p>
                      )}
                    </div>
                  </div>
                ) : isSp ? (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
                    {[
                      {
                        title: "1. BUSINESS PITCH",
                        subtitle: "Turn Your Business Idea Into a Startup",
                        desc: "Designed for women students with entrepreneurial ideas, startup concepts, or business models addressing market needs and customer problems.",
                        suitable: ["Startup ideas", "New business concepts", "Business model innovations"],
                        demonstrate: ["Problem and market opportunity", "Proposed business solution", "Target customers", "USP", "Business model and revenue strategy", "Market potential", "Growth and scalability"],
                      },
                      {
                        title: "2. INNOVATION PITCH",
                        subtitle: "Transform Your Ideas Into Innovative Solutions",
                        desc: "Designed for women students showcasing innovative ideas, technology-driven projects, prototypes, and practical solutions to real-world challenges.",
                        suitable: ["Innovative projects", "Engineering projects", "Technology-based solutions", "Working prototypes", "Social impact innovations"],
                        demonstrate: ["Innovation and originality", "Proposed project", "Uniqueness of the project", "Technical feasibility", "Prototype design or development"],
                      },
                    ].map((cat, idx) => (
                      <div
                        key={cat.title}
                        className="ed-stagger-item"
                        style={{
                          animationDelay: `${idx * 90}ms`,
                          padding: "20px",
                          borderRadius: "18px",
                          background: "#faf5ff",
                          border: "1.5px solid rgba(192,38,211,0.22)",
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        <div>
                          <span style={{ fontSize: "11px", fontWeight: 900, color: "#C026D3", letterSpacing: "0.6px" }}>{cat.title}</span>
                          <h5 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "17px", fontWeight: 900, color: "#0f172a", margin: "4px 0 6px" }}>{cat.subtitle}</h5>
                          <p style={{ margin: 0, fontSize: "13px", color: "#475569", lineHeight: 1.55 }}>{cat.desc}</p>
                        </div>

                        <div style={{ background: "#ffffff", padding: "12px 14px", borderRadius: "12px", border: "1px solid #e9d5ff" }}>
                          <strong style={{ fontSize: "11px", color: "#7C3AED", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>Suitable For</strong>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                            {cat.suitable.map((s) => (
                              <span key={s} style={{ fontSize: "11.5px", fontWeight: 700, padding: "3px 8px", borderRadius: "6px", background: "#faf5ff", color: "#4c1d95" }}>{s}</span>
                            ))}
                          </div>
                        </div>

                        <div style={{ background: "#ffffff", padding: "12px 14px", borderRadius: "12px", border: "1px solid #e9d5ff" }}>
                          <strong style={{ fontSize: "11px", color: "#0f172a", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>What Participants Need to Demonstrate</strong>
                          <ul style={{ margin: 0, paddingLeft: "16px", fontSize: "12.5px", color: "#334155", lineHeight: 1.65 }}>
                            {cat.demonstrate.map((d) => <li key={d}>{d}</li>)}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : selectedPsCategory ? (() => {
                  const psMap = customEdition?.metadata?.problemStatementsByDomain || {};
                  const matchingKey = Object.keys(psMap).find(
                    (k) => k.toLowerCase() === selectedPsCategory.toLowerCase() || k.toLowerCase().includes(selectedPsCategory.toLowerCase()) || selectedPsCategory.toLowerCase().includes(k.toLowerCase())
                  );
                  const fallbackByCat: Record<string, string[]> = {
                    "AI & ML": [
                      "Smart Academic Assistant & Personalized Revision Planner using NLP",
                      "Real-time Plant Disease & Soil Deficiency Detection from Mobile Photos",
                      "Automated Invoice & Fraud Anomaly Classifier for SMEs",
                    ],
                    "Cloud Computing": [
                      "Auto-scaling Multi-Region College Exam Portal Architecture",
                      "Serverless Cost Optimizer & Idle Resource Cleanup Dashboard",
                    ],
                    "FinTech": [
                      "UPI Micro-Savings & Expense Guard App for College Students",
                      "Peer-Verified Campus Marketplace Escrow Workflow",
                    ],
                    "SAAS": [
                      "Unified Club & Event Attendance / Certificate Automation SaaS",
                      "Lightweight Client Feedback & Ticket Triage Hub for Startups",
                    ],
                    "Cybersecurity": [
                      "Phishing URL & QR Code Safety Scanner Browser Extension",
                      "Automated Credential Leak & API Key Exposure Checker for Student Repos",
                    ],
                    "Open Innovation": [
                      "Low-Cost IoT Smart Water Usage Monitor for Hostels & Campuses",
                      "Voice-Assisted Local Transport Guide for Commuter Students",
                    ],
                  };
                  const statements =
                    (matchingKey && Array.isArray(psMap[matchingKey]) && psMap[matchingKey].length > 0
                      ? psMap[matchingKey]
                      : fallbackByCat[selectedPsCategory]) || [
                      `Build an innovative, scalable solution addressing real-world challenges in ${selectedPsCategory}.`,
                    ];
                  return (
                    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                        <button
                          type="button"
                          onClick={() => setSelectedPsCategory(null)}
                          style={{
                            padding: "8px 14px",
                            borderRadius: "9px",
                            background: "#f8fafc",
                            border: "1.5px solid #cbd5e1",
                            color: "#0f172a",
                            fontSize: "12.5px",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          ← Back to All Domains
                        </button>
                        <button
                          type="button"
                          onClick={() => onProceedToRegister("hackpick", selectedPsCategory)}
                          style={{
                            padding: "9px 16px",
                            borderRadius: "9px",
                            background: accentGrad,
                            border: "none",
                            color: "#ffffff",
                            fontSize: "12.5px",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          Register in {selectedPsCategory} →
                        </button>
                      </div>

                      <div style={{ padding: "18px 20px", borderRadius: "16px", background: "#eff6ff", border: "1.5px solid #93c5fd" }}>
                        <div style={{ fontSize: "11px", fontWeight: 800, color: "#2563EB", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                          Problem Statements
                        </div>
                        <h5 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "4px 0 12px 0" }}>
                          {selectedPsCategory}
                        </h5>
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                          {statements.map((ps, sIdx) => (
                            <div
                              key={sIdx}
                              style={{
                                padding: "14px 16px",
                                borderRadius: "12px",
                                background: "#ffffff",
                                border: "1.5px solid #dbeafe",
                                fontSize: "13.5px",
                                fontWeight: 600,
                                color: "#0f172a",
                                lineHeight: 1.5,
                              }}
                            >
                              <span style={{ color: "#2563EB", fontWeight: 900, marginRight: "8px" }}>
                                PS-{String(sIdx + 1).padStart(2, "0")}:
                              </span>
                              {ps}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })() : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                    {((customEdition?.domains && customEdition.domains.length > 0)
                      ? customEdition.domains.map((domName) => {
                          const preset = HACKPICK_CATEGORIES.find((c) => c.name.toLowerCase() === domName.toLowerCase());
                          const count = (customEdition.metadata?.problemStatementsByDomain?.[domName] || []).length;
                          return {
                            name: domName,
                            desc: preset?.desc || (count > 0 ? `${count} official problem statement(s) available` : "Industry-aligned challenges for innovative prototypes"),
                          };
                        })
                      : HACKPICK_CATEGORIES
                    ).map((cat, idx) => (
                      <div
                        key={cat.name}
                        className="ed-stagger-item glacier-card"
                        style={{
                          animationDelay: `${idx * 70}ms`,
                          padding: "16px",
                          borderRadius: "16px",
                          background: "#f8fafc",
                          border: "1.5px solid #e2e8f0",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          gap: "12px",
                        }}
                      >
                        <div>
                          <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "16px", color: "#0f172a", display: "block", marginBottom: "4px" }}>
                            {cat.name}
                          </strong>
                          <span style={{ fontSize: "12.5px", color: "#475569", lineHeight: 1.5 }}>{cat.desc}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedPsCategory(cat.name)}
                          className="glacier-btn"
                          style={{
                            alignSelf: "flex-start",
                            padding: "7px 12px",
                            borderRadius: "8px",
                            background: "#ffffff",
                            border: "1px solid #cbd5e1",
                            color: "#2563EB",
                            fontSize: "12px",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          Explore Problem Statements →
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            {/* ── SECTION 05: EVALUATION CRITERIA ── */}
            <div className={`ed-tab-fade ed-section-pane ${activeSection === "criteria" ? "is-active" : ""}`}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: accentHex, textTransform: "uppercase", letterSpacing: "0.7px" }}>
                      JUDGING FRAMEWORK
                    </span>
                    <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "4px 0 0" }}>
                      Evaluation Criteria
                    </h4>
                  </div>

                  {isSp && (
                    <div style={{ display: "flex", gap: "6px" }}>
                      {(["business", "innovation"] as const).map((trk) => (
                        <button
                          key={trk}
                          type="button"
                          onClick={() => setShepitchTrackView(trk)}
                          style={{
                            padding: "7px 12px",
                            borderRadius: "8px",
                            border: "1px solid #cbd5e1",
                            background: shepitchTrackView === trk ? accentGrad : "#ffffff",
                            color: shepitchTrackView === trk ? "#ffffff" : "#334155",
                            fontSize: "12px",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          {trk === "business" ? "Business Pitch" : "Innovation Pitch"}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {isSp ? (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
                    <div style={{ padding: "18px", borderRadius: "16px", background: "#faf5ff", border: "1.5px solid rgba(192,38,211,0.22)", display: "flex", flexDirection: "column", gap: "10px" }}>
                      <strong style={{ fontSize: "15px", color: "#7C3AED", fontFamily: "'Outfit', sans-serif" }}>
                        Business Pitch Evaluation
                      </strong>
                      {[
                        { param: "Innovation", detail: "Originality of the business concept" },
                        { param: "Problem Understanding", detail: "Identification of customer needs" },
                        { param: "Market Opportunity", detail: "Target market and demand" },
                        { param: "Business Model", detail: "Revenue and business sustainability" },
                        { param: "Scalability", detail: "Growth and expansion potential" },
                        { param: "Presentation", detail: "Communication and pitching skills" },
                      ].map((row) => (
                        <div key={row.param} style={{ padding: "10px 12px", borderRadius: "10px", background: "#ffffff", border: "1px solid #e9d5ff" }}>
                          <strong style={{ fontSize: "13px", color: accentHex, display: "block" }}>{row.param}</strong>
                          <span style={{ fontSize: "12.5px", color: "#475569" }}>{row.detail}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ padding: "18px", borderRadius: "16px", background: "#fdf2f8", border: "1.5px solid rgba(236,72,153,0.22)", display: "flex", flexDirection: "column", gap: "10px" }}>
                      <strong style={{ fontSize: "15px", color: "#be185d", fontFamily: "'Outfit', sans-serif" }}>
                        Innovation Pitch Evaluation
                      </strong>
                      {[
                        { param: "Innovation", detail: "Originality and creativity" },
                        { param: "Problem Understanding", detail: "Understanding of the identified challenge" },
                        { param: "Technical Feasibility", detail: "Possibility of implementation" },
                        { param: "Practical Application", detail: "Real-world usefulness" },
                        { param: "Prototype Quality", detail: "Design and functionality" },
                        { param: "Presentation", detail: "Clarity and communication" },
                      ].map((row) => (
                        <div key={row.param} style={{ padding: "10px 12px", borderRadius: "10px", background: "#ffffff", border: "1px solid #fbcfe8" }}>
                          <strong style={{ fontSize: "13px", color: "#be185d", display: "block" }}>{row.param}</strong>
                          <span style={{ fontSize: "12.5px", color: "#475569" }}>{row.detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                    {(meta?.evaluationCriteria && meta.evaluationCriteria.length > 0
                      ? meta.evaluationCriteria
                      : [
                          { param: "Innovation", detail: "Originality and creativity of the idea" },
                          { param: "Problem Understanding", detail: "Understanding of the selected challenge" },
                          { param: "Technical Feasibility", detail: "Possibility of implementing the solution" },
                          { param: "Practical Application", detail: "Real-world usefulness" },
                          { param: "Prototype Quality", detail: "Design, functionality and execution" },
                          { param: "Presentation", detail: "Clarity and communication" },
                        ]
                    ).map((row, idx) => (
                      <div
                        key={row.param}
                        className="ed-stagger-item"
                        style={{
                          animationDelay: `${idx * 65}ms`,
                          padding: "16px",
                          borderRadius: "14px",
                          background: "#f8fafc",
                          border: "1.5px solid #e2e8f0",
                        }}
                      >
                        <strong style={{ fontSize: "14px", color: accentHex, display: "block", marginBottom: "4px" }}>
                          {row.param}
                        </strong>
                        <span style={{ fontSize: "13px", color: "#475569", lineHeight: 1.5 }}>{row.detail}</span>
                      </div>
                    ))}
                  </div>
                )}

                {meta?.eligibilityCriteria && (
                  <div style={{ padding: "14px 16px", borderRadius: "12px", background: "#ffffff", border: "1px solid #cbd5e1", fontSize: "13px", color: "#0f172a" }}>
                    <strong style={{ color: accentHex }}>Who Can Participate / Eligibility:</strong> {meta.eligibilityCriteria}
                  </div>
                )}

                <div style={{ padding: "14px 16px", borderRadius: "12px", background: softTint, fontSize: "12.5px", fontWeight: 700, color: "#334155", lineHeight: 1.6 }}>
                  <div>Every submission will be evaluated based on the quality of the proposed solution and its potential to address the selected problem.</div>
                  <div>The evaluation panel will assess participants at different stages according to the requirements of each round.</div>
                  {!isSp && (
                    <div style={{ marginTop: "4px", color: accentHex }}>
                      The organisers will finalize the scoring weights and round-wise judging rubric before evaluation stages.
                    </div>
                  )}
                </div>
              </div>

            {/* ── SECTION 06: PRIZES, INTERNSHIPS & WHY JOIN ── */}
            <div className={`ed-tab-fade ed-section-pane ${activeSection === "prizes" ? "is-active" : ""}`}>
                <div
                  style={{
                    padding: "22px 24px",
                    borderRadius: "20px",
                    background: isSp ? "linear-gradient(135deg, #2e1065 0%, #581c87 100%)" : "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)",
                    color: "#ffffff",
                  }}
                >
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#fde047", letterSpacing: "0.7px", textTransform: "uppercase" }}>
                    PRIZES &amp; INTERNSHIP REWARDS
                  </span>
                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(24px, 4vw, 32px)", fontWeight: 900, margin: "4px 0" }}>
                    {meta?.prizeSummary ? meta.prizeSummary : isSp ? "₹60,000 Total Cash Prize Pool" : "₹1,00,000 Total Cash Prize Pool"}
                  </h4>
                  <p style={{ margin: 0, fontSize: "13px", color: "#e2e8f0" }}>
                    {isSp
                      ? "ShePitch celebrates women who dream, innovate, and create meaningful change."
                      : "Your next opportunity could start here — showcase your skills and get noticed by industry."}
                  </p>
                </div>

                {meta?.prizesList && meta.prizesList.length > 0 ? (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "12px" }}>
                      {meta.prizesList.map((p) => (
                        <div key={p.label} style={{ padding: "16px", borderRadius: "14px", background: p.label.toLowerCase().includes("women") ? "#fdf2f8" : isSp ? "#faf5ff" : "#eff6ff", border: p.label.toLowerCase().includes("women") ? "1.5px solid rgba(236,72,153,0.35)" : isSp ? "1.5px solid rgba(192,38,211,0.22)" : "1.5px solid rgba(37,99,235,0.22)" }}>
                          <span style={{ fontSize: "11px", fontWeight: 800, color: p.label.toLowerCase().includes("women") ? "#db2777" : accentHex }}>{p.label}</span>
                          <div style={{ fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "4px 0" }}>{p.amount}</div>
                          <div style={{ fontSize: "12px", color: "#475569", fontWeight: 600, lineHeight: 1.45 }}>{p.note}</div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : isSp ? (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "14px" }}>
                      {["BUSINESS PITCH", "INNOVATION PITCH"].map((track) => (
                        <div key={track} style={{ padding: "18px", borderRadius: "16px", background: "#faf5ff", border: "1.5px solid rgba(192,38,211,0.22)" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                            <strong style={{ fontSize: "14px", color: "#0f172a" }}>{track}</strong>
                            <span style={{ fontSize: "12px", fontWeight: 900, color: "#C026D3" }}>₹30,000 Pool</span>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
                            {["1st Prize – ₹12,000", "2nd Prize – ₹10,000", "3rd Prize – ₹8,000"].map((p) => (
                              <div key={p} style={{ padding: "8px 12px", borderRadius: "9px", background: "#ffffff", border: "1px solid #e9d5ff", fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>
                                {p}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                      <div style={{ padding: "16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                        <strong style={{ fontSize: "13.5px", color: "#0f172a", display: "block", marginBottom: "4px" }}>Recognition for Winning Teams</strong>
                        <span style={{ fontSize: "12.5px", color: "#475569" }}>Cash prizes, Recognition certificates, Opportunity to develop business ideas and innovations.</span>
                      </div>
                      <div style={{ padding: "16px", borderRadius: "14px", background: "#faf5ff", border: "1px solid #e9d5ff" }}>
                        <strong style={{ fontSize: "13.5px", color: "#7e22ce", display: "block", marginBottom: "4px" }}>Top 15 Best Teams</strong>
                        <span style={{ fontSize: "12.5px", color: "#6b21a8" }}>Product Development Internship opportunities + Participation certificates.</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
                      {[
                        { pos: "01 • 1st Prize", amt: "₹20,000", note: "Cash Prize + Stipend Internship (Winning 3 Teams) + Certificate" },
                        { pos: "02 • 2nd Prize", amt: "₹15,000", note: "Cash Prize + Stipend Internship (Winning 3 Teams) + Certificate" },
                        { pos: "03 • 3rd Prize", amt: "₹10,000", note: "Cash Prize + Stipend Internship (Winning 3 Teams) + Certificate" },
                      ].map((p) => (
                        <div key={p.pos} style={{ padding: "16px", borderRadius: "14px", background: "#eff6ff", border: "1.5px solid rgba(37,99,235,0.22)" }}>
                          <span style={{ fontSize: "11px", fontWeight: 800, color: "#2563EB" }}>{p.pos}</span>
                          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "4px 0" }}>{p.amt}</div>
                          <div style={{ fontSize: "11.5px", color: "#475569", fontWeight: 600, lineHeight: 1.45 }}>{p.note}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                      <div style={{ padding: "16px", borderRadius: "14px", background: "#fdf2f8", border: "1px solid #fbcfe8" }}>
                        <strong style={{ fontSize: "13.5px", color: "#be185d", display: "block", marginBottom: "4px" }}>Top 3 Teams in Only Women&apos;s Category</strong>
                        <span style={{ fontSize: "12.5px", color: "#9d174d" }}>Cash Prize ₹5,000 + Product Development Internship for all 3 teams + Participation certificates.</span>
                      </div>
                      <div style={{ padding: "16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                        <strong style={{ fontSize: "13.5px", color: "#0f172a", display: "block", marginBottom: "4px" }}>Top 15 Best Teams</strong>
                        <span style={{ fontSize: "12.5px", color: "#475569" }}>Cash Prize ₹3,000 + Product Development Internship for all 15 teams + Participation certificates.</span>
                      </div>
                      <div style={{ padding: "16px", borderRadius: "14px", background: "#eff6ff", border: "1px solid #bfdbfe" }}>
                        <strong style={{ fontSize: "13.5px", color: "#1d4ed8", display: "block", marginBottom: "4px" }}>Top 230 Team of Excellence</strong>
                        <span style={{ fontSize: "12.5px", color: "#1e40af" }}>Guaranteed Project Internship for all 230 teams + Participation certificates.</span>
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <div style={{ fontSize: "12px", fontWeight: 900, color: "#0f172a", textTransform: "uppercase", marginBottom: "10px" }}>
                    Why {isCustomBuilt && customEdition ? customEdition.title : isSp ? "ShePitch?" : "HACKPICK?"}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px" }}>
                    {(meta?.whyEvent && meta.whyEvent.length > 0
                      ? meta.whyEvent
                      : isSp
                      ? SHEPITCH_WHY
                      : HACKPICK_WHY
                    ).map((w, idx) => (
                      <div
                        key={w.title}
                        className="ed-stagger-item"
                        style={{
                          animationDelay: `${idx * 60}ms`,
                          padding: "13px 14px",
                          borderRadius: "12px",
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <strong style={{ fontSize: "13px", color: "#0f172a", display: "block", marginBottom: "3px" }}>{w.title}</strong>
                        <span style={{ fontSize: "12px", color: "#64748b", lineHeight: 1.45 }}>{w.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            {/* ── SECTION 07: EVENT TIMELINE & REGISTRATION ── */}
            <div className={`ed-tab-fade ed-section-pane ${activeSection === "timeline" ? "is-active" : ""}`}>
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: accentHex, textTransform: "uppercase", letterSpacing: "0.7px" }}>
                    EVENT SCHEDULE &amp; REGISTRATION
                  </span>
                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "4px 0 0" }}>
                    Event Timeline
                  </h4>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                  {(meta?.timeline && meta.timeline.length > 0
                    ? meta.timeline
                    : isSp
                    ? SHEPITCH_TIMELINE
                    : HACKPICK_TIMELINE
                  ).map((item, idx) => (
                    <div
                      key={item.activity}
                      className="ed-stagger-item"
                      style={{
                        animationDelay: `${idx * 45}ms`,
                        padding: "12px 14px",
                        borderRadius: "12px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#0f172a" }}>{item.activity}</span>
                      <span style={{ fontSize: "12px", fontWeight: 800, color: accentHex, whiteSpace: "nowrap" }}>{item.schedule}</span>
                    </div>
                  ))}
                </div>

                <div style={{ padding: "18px 20px", borderRadius: "16px", background: softTint, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px" }}>
                  <div>
                    <div style={{ fontSize: "12px", fontWeight: 900, color: accentHex, textTransform: "uppercase" }}>
                      {isSp ? "YOUR IDEA DESERVES A STAGE." : "REGISTRATION DETAILS"}
                    </div>
                    <div style={{ fontSize: "14.5px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                      {isSp
                        ? `Registration Fee: ₹${effectiveFee} Per Student • Eligibility: Women Students Only`
                        : `${feeDisplay} • ${meta?.registrationWindow || "Registration Opens: Dec 8, 2026 • Registration Closes: Jan 15, 2027"}`}
                    </div>
                    <div style={{ fontSize: "12px", color: "#475569", marginTop: "3px" }}>
                      {meta?.calendarDate ? `Event Calendar Date: ${meta.calendarDate} • ` : ""}
                      Final Venue: Will be revealed to the selected {isSp ? "finalist teams" : "Top 250 teams"}.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onProceedToRegister(eventKey)}
                    className="glacier-btn"
                    style={{
                      padding: "11px 20px",
                      borderRadius: "10px",
                      background: accentGrad,
                      border: "none",
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    REGISTER NOW →
                  </button>
                </div>
              </div>

            {/* ── SECTION 08: PARTNERS, ORGANISER, PAST HIGHLIGHTS GALLERY & CONTACT ── */}
            <div className={`ed-tab-fade ed-section-pane ${activeSection === "contact" ? "is-active" : ""}`}>
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: accentHex, textTransform: "uppercase", letterSpacing: "0.7px" }}>
                    ECOSYSTEM, ORGANISER &amp; SUPPORT
                  </span>
                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "4px 0 0" }}>
                    Partners, Past Highlights &amp; Contact
                  </h4>
                </div>

                {/* Partner Logos Grid + Organized By */}
                <div style={{ padding: "18px", borderRadius: "18px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginBottom: "14px" }}>
                    <div>
                      <strong style={{ fontSize: "15px", color: "#0f172a", display: "block", marginBottom: "4px" }}>
                        Our Partners &amp; Organised By
                      </strong>
                      <p style={{ fontSize: "12.5px", color: "#475569", margin: 0, lineHeight: 1.55 }}>
                        {meta?.organizedBy?.description
                          ? meta.organizedBy.description
                          : isSp
                          ? "Organised by UGHAM Innovation OPC Private Limited — empowering students through innovation development, skill development, industry connections, and career opportunities."
                          : "Organised by Altruisty Innovation Private Limited — encouraging student innovation, industry-oriented problem-solving, and career opportunities for emerging talent."}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: "10px" }}>
                    {partnerLogosToShow.map((pt, pIdx) => (
                      <div
                        key={`${pt.name}-${pIdx}`}
                        className="ed-partner-logo-card ed-stagger-item"
                        style={{ animationDelay: `${pIdx * 65}ms` }}
                      >
                        <img
                          src={pt.logoUrl || "/assets/img/u-logo.png"}
                          alt={pt.name}
                          style={{ height: "38px", width: "auto", maxWidth: "100%", objectFit: "contain" }}
                        />
                        <div>
                          <div style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a" }}>{pt.name}</div>
                          <div style={{ fontSize: "10px", fontWeight: 700, color: accentHex, textTransform: "uppercase", letterSpacing: "0.4px" }}>{pt.role}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Past Events & Highlights Gallery with Official Stamp */}
                <div style={{ padding: "18px", borderRadius: "18px", background: "#ffffff", border: "1.5px solid #e2e8f0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
                    <div>
                      <strong style={{ fontSize: "15px", color: "#0f172a", display: "block" }}>
                        Past Events &amp; Highlights Gallery
                      </strong>
                      <span style={{ fontSize: "12px", color: "#64748b" }}>
                        {meta?.pastHighlightsNote || "Previous finale stages, prototype demos & mentor interactions"}
                      </span>
                    </div>
                    <span style={{ fontSize: "10.5px", fontWeight: 900, padding: "4px 10px", borderRadius: "999px", background: softTint, color: accentHex }}>
                      VERIFIED ARCHIVE STAMPS
                    </span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: "12px" }}>
                    {pastGalleryToShow.map((shot, sIdx) => (
                      <div
                        key={`${shot.src}-${sIdx}`}
                        className="ed-past-gallery-card ed-stagger-item"
                        style={{ animationDelay: `${sIdx * 80}ms` }}
                      >
                        <img
                          src={shot.src}
                          alt={shot.caption}
                          style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.88, display: "block" }}
                        />
                        <div className="ed-past-stamp">
                          <img src="/assets/img/u-logo.png" alt="Stamp" style={{ width: "12px", height: "12px", objectFit: "contain" }} />
                          <span>{shot.stamp}</span>
                        </div>
                        <div
                          style={{
                            position: "absolute",
                            left: 0,
                            right: 0,
                            bottom: 0,
                            padding: "18px 12px 10px",
                            background: "linear-gradient(180deg, transparent 0%, rgba(15,23,42,0.88) 100%)",
                            color: "#ffffff",
                            fontSize: "11.5px",
                            fontWeight: 700,
                          }}
                        >
                          {shot.caption}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Contact Desk */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                  <div style={{ padding: "16px", borderRadius: "14px", background: "#ffffff", border: "1px solid #e2e8f0" }}>
                    <strong style={{ fontSize: "13.5px", color: "#0f172a", display: "block", marginBottom: "6px" }}>Contact Us</strong>
                    <div style={{ fontSize: "12.5px", color: "#475569", display: "flex", flexDirection: "column", gap: "4px" }}>
                      <span>Phone: <strong style={{ color: "#0f172a" }}>{meta?.contactInfo?.phone || "+91 86678 39838"}</strong></span>
                      <span>Email: <strong style={{ color: accentHex }}>{meta?.contactInfo?.email || "info@ugham.com"}</strong></span>
                    </div>
                  </div>
                  <div style={{ padding: "16px", borderRadius: "14px", background: "#ffffff", border: "1px solid #e2e8f0" }}>
                    <strong style={{ fontSize: "13.5px", color: "#0f172a", display: "block", marginBottom: "6px" }}>Collaborations</strong>
                    <div style={{ fontSize: "12.5px", color: "#475569", lineHeight: 1.5 }}>
                      {meta?.contactInfo?.collaborationNote || "Open for collaborations with colleges, companies, industry experts, mentors, and internship partners."}
                    </div>
                  </div>
                </div>

                {/* Final Call to Action Banner */}
                <div
                  style={{
                    padding: "24px",
                    borderRadius: "20px",
                    background: isSp ? "linear-gradient(135deg, #2e1065 0%, #581c87 100%)" : "linear-gradient(135deg, #0b1120 0%, #1e3a8a 100%)",
                    color: "#ffffff",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "16px",
                  }}
                >
                  <div>
                    <h5 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, margin: "0 0 4px" }}>
                      {isCustomBuilt && customEdition
                        ? `ARE YOU READY FOR ${customEdition.title.toUpperCase()}?`
                        : isSp
                        ? "ARE YOU READY TO SHEPITCH?"
                        : "ARE YOU READY TO HACKPICK?"}
                    </h5>
                    <div style={{ fontSize: "12px", fontWeight: 800, color: isSp ? "#f5d0fe" : "#93c5fd", letterSpacing: "0.7px", marginBottom: "6px" }}>
                      {displaySubtitle}
                    </div>
                    <p style={{ margin: 0, fontSize: "13px", color: "#e2e8f0" }}>
                      {isCustomBuilt && customEdition
                        ? customEdition.description
                        : isSp
                        ? "Pitch your business. Showcase your innovation. Connect with industry. Your idea deserves a stage."
                        : "Take on real-world challenges. Develop innovative solutions. Build working prototypes. Your idea deserves a stage."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onProceedToRegister(eventKey)}
                    className="glacier-btn"
                    style={{
                      padding: "12px 24px",
                      borderRadius: "12px",
                      background: accentGrad,
                      border: "none",
                      color: "#ffffff",
                      fontSize: "13.5px",
                      fontWeight: 900,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    REGISTER NOW →
                  </button>
                </div>
              </div>
          </div>
        </div>
      </div>
    </div>
  );
}
