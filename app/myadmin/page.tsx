"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import { RegistrationRecord } from "@/lib/db";
import CustomSelect from "@/components/CustomSelect";
import AnimatedCheckbox from "@/components/AnimatedCheckbox";
import type { EventEditionRecord, CustomFormFieldDef, EventRoundTemplate } from "@/lib/editions";
import type { SupportQueryRecord } from "@/lib/support";
import AdminEventWorkspace, { matchesEventSeries } from "@/components/AdminEventWorkspace";
import AdminFeedbackManager from "@/components/AdminFeedbackManager";
import AdminReviewsManager from "@/components/AdminReviewsManager";
import AdminVolunteersPanel from "@/components/admin/AdminVolunteersPanel";
import AdminWarningStudentsPanel from "@/components/admin/AdminWarningStudentsPanel";
import AdminResendSection from "@/components/admin/AdminResendSection";
import AdminPagination from "@/components/admin/AdminPagination";
import { SequentialEventTimer, HACKPICK_PHASES, SHEPITCH_PHASES } from "@/components/RoundCountdown";
import type { JuryCredentialRecord } from "@/lib/juries";

const LOGO_GRADIENT = "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)";
const HACKPICK_BLUE_GRADIENT = "linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)";

const ROUND_STATUS_OPTIONS = [
  { value: "Round 1 (PPT & Video Submission)", label: "Round 1: PPT & Video Submission" },
  { value: "Round 2 (Prototype & Video Explanation)", label: "Round 2: Prototype & Video Explanation" },
  { value: "Round 3 (Present to Juries)", label: "Round 3: Present to Juries" },
  { value: "Round 3 / 4 (Offline Grand Finale)", label: "Round 3 / 4: Offline Grand Finale" },
  { value: "Round 1 - Not Selected (Participation Certificate)", label: "Round 1: Not Selected (Participation Certificate)" },
  { value: "Round 2 - Not Selected (Appreciation Certificate)", label: "Round 2: Not Selected (Appreciation Certificate)" },
  { value: "Round 3 - Not Selected (Excellence Certificate)", label: "Round 3: Not Selected (Excellence Certificate)" },
  { value: "Winner Team", label: "Winner Team (Grand Finale Champion)" },
];

function TablePagination({
  currentPage,
  totalItems,
  pageSize = 5,
  onPageChange,
  itemName = "records",
}: {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  itemName?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalItems);

  if (totalItems === 0) return null;

  return (
    <div
      style={{
        padding: "14px 20px",
        borderTop: "1.5px solid #f1f5f9",
        background: "#ffffff",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "12px",
        fontSize: "13px",
        color: "#64748b",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <span>
          Showing <strong>{startIndex}</strong> to <strong>{endIndex}</strong> of <strong>{totalItems}</strong> {itemName}
        </span>
        <span
          style={{
            fontSize: "11px",
            background: "rgba(124, 58, 237, 0.08)",
            padding: "2px 8px",
            borderRadius: "6px",
            color: "#7C3AED",
            fontWeight: 800,
          }}
        >
          5 per page
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        {/* Previous Button */}
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="glacier-btn"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            padding: "6px 12px",
            borderRadius: "100px",
            border: "1.5px solid #e2e8f0",
            background: currentPage === 1 ? "#f8fafc" : "#ffffff",
            color: currentPage === 1 ? "#94a3b8" : "#334155",
            fontWeight: 700,
            fontSize: "12px",
            cursor: currentPage === 1 ? "not-allowed" : "pointer",
            transition: "all 0.15s ease",
          }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          <span>Prev</span>
        </button>

        {/* Premium Circular Round Page Numbers */}
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
          <button
            key={pageNum}
            type="button"
            onClick={() => onPageChange(pageNum)}
            className="glacier-btn"
            style={{
              width: "36px",
              height: "36px",
              padding: "0",
              borderRadius: "50%",
              border: pageNum === currentPage ? "1.5px solid #7C3AED" : "1.5px solid #e2e8f0",
              background: pageNum === currentPage ? LOGO_GRADIENT : "#ffffff",
              color: pageNum === currentPage ? "#ffffff" : "#334155",
              fontWeight: 800,
              fontSize: "12.5px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "all 0.15s ease",
              boxShadow: pageNum === currentPage ? "0 4px 12px rgba(124, 58, 237, 0.28)" : "0 1px 3px rgba(15, 23, 42, 0.04)",
            }}
          >
            {pageNum}
          </button>
        ))}

        {/* Next Button */}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="glacier-btn"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            padding: "6px 12px",
            borderRadius: "100px",
            border: "1.5px solid #e2e8f0",
            background: currentPage === totalPages ? "#f8fafc" : "#ffffff",
            color: currentPage === totalPages ? "#94a3b8" : "#334155",
            fontWeight: 700,
            fontSize: "12px",
            cursor: currentPage === totalPages ? "not-allowed" : "pointer",
            transition: "all 0.15s ease",
          }}
        >
          <span>Next</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </button>
      </div>
    </div>
  );
}

export default function MyAdminPage() {
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [colleges, setColleges] = useState<string[]>([]);
  const [newCollegeInput, setNewCollegeInput] = useState("");
  const [collegeSearch, setCollegeSearch] = useState("");
  const [collegeMessage, setCollegeMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterEvent, setFilterEvent] = useState<"all" | "shepitch" | "shepitch_chennai" | "shepitch_coimbatore" | "hackpick">("all");
  const [activeTab, setActiveTab] = useState<"overview" | "shepitch" | "hackpick" | "volunteers" | "support-queries" | "feedback" | "reviews" | "brevo-db" | "warning">("overview");
  const [shepitchEditionTab, setShepitchEditionTab] = useState<"shepitch_chennai" | "shepitch_coimbatore">("shepitch_chennai");
  const [juries, setJuries] = useState<JuryCredentialRecord[]>([]);
  const [paymentsFilterEvent, setPaymentsFilterEvent] = useState<"all" | "shepitch" | "shepitch_chennai" | "shepitch_coimbatore" | "hackpick">("all");
  const [paymentsSearchQuery, setPaymentsSearchQuery] = useState("");
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resendingEmail, setResendingEmail] = useState<string | null>(null);
  const [emailSendSuccessMsg, setEmailSendSuccessMsg] = useState("");
  const [emailSearchQuery, setEmailSearchQuery] = useState("");
  const [emailFilterStatus, setEmailFilterStatus] = useState<"all" | "sent" | "pending" | "failed">("all");
  const [showDiagnosticsTest, setShowDiagnosticsTest] = useState(false);

  // WhatsApp links quick editor on Overview
  const [whatsappDrafts, setWhatsappDrafts] = useState<Record<string, string>>({});
  const [savingWhatsappSlug, setSavingWhatsappSlug] = useState<string | null>(null);
  const [whatsappSavedMsg, setWhatsappSavedMsg] = useState("");

  // Warning Deletion Console States (requires password del@123)
  const [warningSubTab, setWarningSubTab] = useState<"teams" | "colleges" | "emails" | "students">("teams");
  const [warningPage, setWarningPage] = useState(1);
  const WARNING_PAGE_SIZE = 5;
  const [warningSelectedIds, setWarningSelectedIds] = useState<string[]>([]);
  const [showWarningPasswordModal, setShowWarningPasswordModal] = useState(false);
  const [warningPasswordInput, setWarningPasswordInput] = useState("");
  const [warningError, setWarningError] = useState("");
  const [warningSuccess, setWarningSuccess] = useState("");
  const [warningDeleting, setWarningDeleting] = useState(false);

  // Teams Desk States (Round Status Updates & Collected Round Links per Event)
  const [teamsSubTab, setTeamsSubTab] = useState<"statuses" | "links">("statuses");
  const [teamsEventFilter, setTeamsEventFilter] = useState<string>("shepitch_chennai");
  const [teamsSearchQuery, setTeamsSearchQuery] = useState<string>("");
  const [teamsPage, setTeamsPage] = useState<number>(1);
  const [linksPage, setLinksPage] = useState<number>(1);

  // Event Editions & Versions Manager States
  const [editions, setEditions] = useState<EventEditionRecord[]>([]);
  const [editionsSubTab, setEditionsSubTab] = useState<"active" | "past">("active");
  const [selectedEditionInspect, setSelectedEditionInspect] = useState<string | null>(null);
  const [showCreateEditionForm, setShowCreateEditionForm] = useState<boolean>(false);
  const [newEdSeries, setNewEdSeries] = useState<"shepitch_chennai" | "hackpick" | "shepitch_coimbatore">("shepitch_chennai");
  const [newEdNumber, setNewEdNumber] = useState<number>(3);
  const [newEdTitle, setNewEdTitle] = useState<string>("ShePitch Chennai Edition 3");
  const [newEdBadge, setNewEdBadge] = useState<string>("CHENNAI EDITION 3");
  const [newEdTagline, setNewEdTagline] = useState<string>("Women-led innovation challenge • Chennai Hub");
  const [newEdDesc, setNewEdDesc] = useState<string>("Next edition flagship pitch arena in Chennai for working prototypes & validated venture blueprints.");
  const [newEdPricingMode, setNewEdPricingMode] = useState<"per_member" | "flat_team">("per_member");
  const [newEdFee, setNewEdFee] = useState<number>(99);
  const [newEdMinSize, setNewEdMinSize] = useState<number>(3);
  const [newEdMaxSize, setNewEdMaxSize] = useState<number>(4);
  const [newEdWhatsapp, setNewEdWhatsapp] = useState<string>("https://chat.whatsapp.com/invite/ugham-shepitch-chennai-e3");
  const [newEdSchedule, setNewEdSchedule] = useState<string>("Registrations Open • Chennai Finale");
  const [newEdStatus, setNewEdStatus] = useState<"draft" | "active" | "upcoming" | "past">("active");
  const [editionSaving, setEditionSaving] = useState<boolean>(false);
  const [editionMsg, setEditionMsg] = useState<string>("");
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editingRegistrationClosed, setEditingRegistrationClosed] = useState<boolean>(false);
  const [studioSection, setStudioSection] = useState<
    "identity" | "content" | "rounds" | "criteria_prizes" | "partners_gallery" | "registration"
  >("identity");

  // Extended Event Creation Studio States
  const [newEdBannerImage, setNewEdBannerImage] = useState<string>("/assets/img/shepitch-banner-dummy.svg");
  const [newEdHighlights, setNewEdHighlights] = useState<string>("National-Level Competition\n3 Rounds of Evaluation\nCash Prizes & Internship Fast-Tracks\nVerified Participation Certificates");
  const [newEdAbout, setNewEdAbout] = useState<string>("Designed for aspiring student innovators and startup builders to validate problem statements, craft technical or venture prototypes, and present before industry mentors and investors.");
  const [newEdHowItWorks, setNewEdHowItWorks] = useState<Array<{ step: string; title: string; desc: string }>>([
    { step: "01", title: "Register Your Team", desc: "Lock your squad details and complete instant confirmation." },
    { step: "02", title: "Submit Concept / PPT", desc: "Upload your initial pitch deck or solution architecture." },
    { step: "03", title: "Prototype & Video", desc: "Shortlisted teams submit prototype design & walkthrough video." },
    { step: "04", title: "Grand Finale", desc: "Present live before jury panels, mentors & recruiters." },
  ]);
  const [newEdRounds, setNewEdRounds] = useState<EventRoundTemplate[]>([
    { roundNumber: 1, shortDate: "May 10", title: "Idea & PPT Submission", description: "Submit concept deck using official format.", certificateNote: "Participation Certificate", mode: "Online Submission", selection: "Shortlisted advance to Round 2" },
    { roundNumber: 2, shortDate: "May 22", title: "Prototype & Video Walkthrough", description: "Submit functional design and demo video.", certificateNote: "Appreciation Certificate", mode: "Online Prototype", selection: "Top finalists qualify for Finale" },
    { roundNumber: 3, shortDate: "Jun 05", title: "Offline Grand Finale", description: "Live jury pitch and prototype demonstration.", certificateNote: "Winner & Finalist Honours", mode: "Offline Finale", selection: "Top Winners & Internship Fast-Tracks" },
  ]);
  const [newEdEligibility, setNewEdEligibility] = useState<string>("Open to all college students & recent innovators (2–4 members per team).");
  const [newEdEvaluationText, setNewEdEvaluationText] = useState<string>("Innovation & Originality: Novelty and creative thinking\nProblem Relevance: Real-world impact and clarity\nTechnical Feasibility: Practical architecture & build quality\nPresentation: Clear communication & Q&A confidence");
  const [newEdPrizeSummary, setNewEdPrizeSummary] = useState<string>("₹75,000 Cash Prize Pool + Internship Opportunities");
  const [newEdPrizesList, setNewEdPrizesList] = useState<Array<{ label: string; amount: string; note: string }>>([
    { label: "1st Prize", amount: "₹35,000", note: "Trophy + Merit Certificate + Stipend Internship" },
    { label: "2nd Prize", amount: "₹25,000", note: "Cash Prize + Product Internship Opportunity" },
    { label: "3rd Prize", amount: "₹15,000", note: "Cash Prize + Appreciation Recognition" },
  ]);
  const [newEdWhyText, setNewEdWhyText] = useState<string>("Real Industry Exposure: Present before practicing engineers & founders\nInternship Fast-Tracks: Direct pathways to partner teams\nPortfolio Validation: Official verified certificates for every round");
  const [newEdTimelineText, setNewEdTimelineText] = useState<string>("Registrations Open: Now Live\nRound 1 Submission: May 10\nRound 2 Prototype Review: May 22\nGrand Finale Showcase: Jun 05");
  const [newEdCalendarDate, setNewEdCalendarDate] = useState<string>("May 10 – Jun 05, 2027");
  const [newEdVenue, setNewEdVenue] = useState<string>("");
  const [newEdRegWindow, setNewEdRegWindow] = useState<string>("Registrations Open Now");
  const [newEdPartners, setNewEdPartners] = useState<Array<{ role: string; name: string; logoUrl: string }>>([
    { role: "Organised By", name: "UGHAM Innovation", logoUrl: "/assets/img/u-logo.png" },
    { role: "Ecosystem Partner", name: "Altruisty Innovation", logoUrl: "/assets/img/partner-altruisty.png" },
    { role: "Campus Partner", name: "CampusX", logoUrl: "/assets/img/partner-campusx.png" },
  ]);
  const [newEdOrgName, setNewEdOrgName] = useState<string>("UGHAM Innovation OPC Private Limited");
  const [newEdOrgDesc, setNewEdOrgDesc] = useState<string>("Empowering student builders across India through hands-on innovation arenas, prototyping sprints, and venture showcases.");
  const [newEdPastNote, setNewEdPastNote] = useState<string>("Highlights from previous regional editions & national grand finales");
  const [newEdPastImages, setNewEdPastImages] = useState<string[]>(["/assets/img/event-1.jpg", "/assets/img/event-2.jpg", "/assets/img/final_photo_1.jpg"]);
  const [newEdContactPhone, setNewEdContactPhone] = useState<string>("+91 86678 39838");
  const [newEdContactEmail, setNewEdContactEmail] = useState<string>("ughambusiness@gmail.com");
  const [newEdContactNote, setNewEdContactNote] = useState<string>("Open for campus collaborations, sponsors & technical mentors.");
  const [newEdRegNotification, setNewEdRegNotification] = useState<string>("");
  const [newEdRegMailNote, setNewEdRegMailNote] = useState<string>("");
  const [newEdTracksText, setNewEdTracksText] = useState<string>("Innovation Track, Startup Concept Track");
  const [newEdRequireDomain, setNewEdRequireDomain] = useState<boolean>(true);
  const [newEdEnableWomensCategory, setNewEdEnableWomensCategory] = useState<boolean>(true);
  const [newEdGuideBookUrl, setNewEdGuideBookUrl] = useState<string>("/api/resources/doc?type=guidebook&event=hackpick");
  const [newEdBrochureUrl, setNewEdBrochureUrl] = useState<string>("/api/resources/doc?type=brochure&event=hackpick");
  const [newEdRound1SamplePptUrl, setNewEdRound1SamplePptUrl] = useState<string>("/api/resources/doc?type=round1-ppt&event=hackpick");
  const [newEdRound2SamplePptUrl, setNewEdRound2SamplePptUrl] = useState<string>("/api/resources/doc?type=round2-ppt&event=hackpick");
  const [newEdRound2SampleVideoUrl, setNewEdRound2SampleVideoUrl] = useState<string>("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  const [newEdRound2VideoReqsText, setNewEdRound2VideoReqsText] = useState<string>(
    "Team Introduction & Selected Problem Statement (0:00 – 0:45)\nSystem Architecture, Tech Stack & Design Walkthrough (0:45 – 2:00)\nLive Prototype Demonstration & Workflows (2:00 – 3:30)\nReal-World Scalability & Impact Summary (3:30 – 4:30)\nUpload MP4/Video to Google Drive with Open to View permission"
  );
  const [newEdFinaleGuideUrl, setNewEdFinaleGuideUrl] = useState<string>("/api/resources/doc?type=finale-guide&event=hackpick");
  const [newEdFinaleSamplePptUrl, setNewEdFinaleSamplePptUrl] = useState<string>("/api/resources/doc?type=finale-ppt&event=hackpick");
  const [newEdDomainsText, setNewEdDomainsText] = useState<string>("AI, SAAS, FINTECH, EDUTECH, HEALTHCARE, IOT, OPEN INNOVATION");
  const [newEdCustomFields, setNewEdCustomFields] = useState<CustomFormFieldDef[]>([]);

  // Testing data sandbox toggle (ON by default; OFF hides UGH-TEST-* across Analytics, Registrations, Payments & Colleges)
  const [showTestingData, setShowTestingData] = useState(true);

  // Event Console Drilldown State (Overview Page)
  const [selectedEventConsole, setSelectedEventConsole] = useState<"shepitch_chennai" | "shepitch_coimbatore" | "hackpick" | null>(null);
  const [expandedCollegeKey, setExpandedCollegeKey] = useState<string | null>(null);

  // College Credentials & Portal Management
  const [collegeCredentials, setCollegeCredentials] = useState<any[]>([]);
  const [selectedCollegeForCred, setSelectedCollegeForCred] = useState<string | null>(null);
  const [editingUsername, setEditingUsername] = useState("");
  const [editingPassword, setEditingPassword] = useState("");
  const [credSaveMsg, setCredSaveMsg] = useState("");
  const [updatingTeamId, setUpdatingTeamId] = useState<string | null>(null);
  const [copiedCredCollege, setCopiedCredCollege] = useState<string | null>(null);
  const [expandedCollegeTeams, setExpandedCollegeTeams] = useState<string | null>(null);
  const [editingFeedbackTeamId, setEditingFeedbackTeamId] = useState<string | null>(null);
  const [tempFeedbackText, setTempFeedbackText] = useState("");
  const [collegeSubTab, setCollegeSubTab] = useState<"colleges" | "credentials">("colleges");
  const [collegeFilterEvent, setCollegeFilterEvent] = useState<"all" | "shepitch_chennai" | "shepitch_coimbatore" | "hackpick">("all");
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [manualCollegeSelect, setManualCollegeSelect] = useState<string>("");
  const [manualCustomCollege, setManualCustomCollege] = useState<string>("");
  const [manualUsername, setManualUsername] = useState<string>("");
  const [manualPassword, setManualPassword] = useState<string>("UGH@2026");
  const [manualCredMsg, setManualCredMsg] = useState<string>("");
  const [credSearchQuery, setCredSearchQuery] = useState<string>("");
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

  // Pagination states (5 items per page for all listing areas)
  const [registrationsPage, setRegistrationsPage] = useState(1);
  const [paymentsPage, setPaymentsPage] = useState(1);
  const [collegesPage, setCollegesPage] = useState(1);
  const [credentialsPage, setCredentialsPage] = useState(1);
  const [emailsPage, setEmailsPage] = useState(1);
  const [supportPage, setSupportPage] = useState(1);
  const PAGE_SIZE = 5;

  // Support Queries Management
  const [supportQueries, setSupportQueries] = useState<SupportQueryRecord[]>([]);
  const [supportSubTab, setSupportSubTab] = useState<"open" | "solved">("open");
  const [supportEventTab, setSupportEventTab] = useState<string>("all");
  const [updatingTicketId, setUpdatingTicketId] = useState<string | null>(null);
  const openSupportCount = useMemo(
    () => supportQueries.filter((q) => q.status === "open").length,
    [supportQueries]
  );

  // Database Connection State
  const [dbStatus, setDbStatus] = useState<{
    connected: boolean;
    type: string;
    mode: string;
    host?: string;
    database?: string;
    latencyMs?: number;
    error?: string;
  } | null>(null);

  // SMTP Diagnostics State
  const [smtpInfo, setSmtpInfo] = useState<{
    configured: boolean;
    connected: boolean;
    host: string;
    port: number;
    fromName: string;
    fromAddress: string;
    replyTo: string;
    user: string;
    mode: string;
    hasUser?: boolean;
    hasPass?: boolean;
    statusMessage?: string;
    emailsToday?: number;
    dailyLimit?: number;
    remainingToday?: number;
    dispatchedEmails?: any[];
    analysis?: {
      hostConfigured: boolean;
      portConfigured: boolean;
      userConfigured: boolean;
      passConfigured: boolean;
      domainAuthenticated: boolean;
      relayHandshake: boolean;
      ipRestrictionDetected: boolean;
      ipResolutionHint?: string;
    };
  } | null>(null);
  const [checkingSmtp, setCheckingSmtp] = useState(false);
  const [testRecipient, setTestRecipient] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [authError, setAuthError] = useState("");

  // Fetch registrations
  const fetchRegistrations = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/registrations");
      const data = await res.json();
      if (data.registrations) {
        setRegistrations(data.registrations);
      }
      if (data.databaseStatus) {
        setDbStatus(data.databaseStatus);
      }
    } catch (err) {
      console.error("Error fetching registrations:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch colleges
  const fetchColleges = async () => {
    try {
      const res = await fetch("/api/admin/colleges");
      const data = await res.json();
      if (data.success && Array.isArray(data.colleges)) {
        setColleges(data.colleges);
      }
    } catch (err) {
      console.error("Error fetching colleges:", err);
    }
  };

  // Fetch college credentials for portal management
  const fetchCollegeCredentials = async () => {
    try {
      const res = await fetch("/api/admin/colleges/credentials");
      const data = await res.json();
      if (data.success && Array.isArray(data.credentials)) {
        setCollegeCredentials(data.credentials);
      }
    } catch (err) {
      console.error("Error fetching college credentials:", err);
    }
  };

  const handleSaveCollegeCred = async (collegeName: string) => {
    if (!editingUsername.trim() || !editingPassword.trim()) {
      alert("Username and password are required.");
      return;
    }
    try {
      const res = await fetch("/api/admin/colleges/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collegeName,
          username: editingUsername.trim(),
          password: editingPassword.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCollegeCredentials(data.credentials);
        setCredSaveMsg(`Credentials updated for ${collegeName}!`);
        setTimeout(() => {
          setSelectedCollegeForCred(null);
          setCredSaveMsg("");
        }, 2000);
      }
    } catch (err) {
      console.error("Error saving college credentials:", err);
    }
  };

  const handleManualSaveCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCollege =
      manualCollegeSelect === "__custom__"
        ? manualCustomCollege.trim()
        : manualCollegeSelect.trim();

    if (!targetCollege) {
      alert("Please select an available college or enter a college name.");
      return;
    }
    if (!manualUsername.trim() || !manualPassword.trim()) {
      alert("Username and password are required.");
      return;
    }

    try {
      const res = await fetch("/api/admin/colleges/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collegeName: targetCollege,
          username: manualUsername.trim(),
          password: manualPassword.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCollegeCredentials(data.credentials);
        setManualCredMsg(`Portal credentials saved for ${targetCollege}!`);
        setManualCollegeSelect("");
        setManualCustomCollege("");
        setManualUsername("");
        setManualPassword("UGH@2026");
        setTimeout(() => setManualCredMsg(""), 3500);
      } else {
        alert(data.error || "Failed to save credentials");
      }
    } catch (err) {
      console.error("Error saving manual college credentials:", err);
    }
  };

  const handleDeleteCollegeCred = async (collegeName: string) => {
    if (!confirm(`Revoke portal login credentials for "${collegeName}"?`)) return;
    try {
      const res = await fetch(
        `/api/admin/colleges/credentials?collegeName=${encodeURIComponent(collegeName)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        setCollegeCredentials(data.credentials);
      }
    } catch (err) {
      console.error("Error deleting college credential:", err);
    }
  };

  // Fetch Event Editions & Lifecycle Versions
  const fetchEditions = async () => {
    try {
      const res = await fetch("/api/events/editions");
      const data = await res.json();
      if (data.success && Array.isArray(data.editions)) {
        setEditions(data.editions);
      }
    } catch (err) {
      console.error("Error fetching event editions:", err);
    }
  };

  // Fetch Juries Credentials
  const fetchJuries = async () => {
    try {
      const res = await fetch("/api/admin/juries");
      const data = await res.json();
      if (data.success && Array.isArray(data.juries)) {
        setJuries(data.juries);
      }
    } catch (err) {
      console.error("Error fetching juries:", err);
    }
  };

  // Fetch Student Support Queries
  const fetchSupportQueries = async () => {
    try {
      const res = await fetch("/api/support-queries");
      const data = await res.json();
      if (data.success && Array.isArray(data.queries)) {
        setSupportQueries(data.queries);
      }
    } catch (err) {
      console.error("Error fetching support queries:", err);
    }
  };

  const handleUpdateSupportStatus = async (id: string, status: "open" | "solved") => {
    setUpdatingTicketId(id);
    try {
      const res = await fetch("/api/support-queries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.queries)) {
        setSupportQueries(data.queries);
      }
    } catch (err) {
      console.error("Error updating support ticket status:", err);
    } finally {
      setUpdatingTicketId(null);
    }
  };

  const applyEditionSeriesDefaults = (series: "shepitch_chennai" | "hackpick" | "shepitch_coimbatore") => {
    setNewEdSeries(series);
    const sameSeries = editions.filter((e) => e.series === series);
    const maxEd = sameSeries.reduce((m, e) => Math.max(m, e.editionNumber || 0), series === "shepitch_chennai" ? 2 : 1);
    const nextNum = maxEd + 1;
    setNewEdNumber(nextNum);

    if (series === "shepitch_chennai") {
      setNewEdTitle(`ShePitch Chennai Edition ${nextNum}`);
      setNewEdBadge(`CHENNAI EDITION ${nextNum}`);
      setNewEdTagline("Women-led innovation challenge • Chennai Hub");
      setNewEdDesc("Flagship women-led startup & prototype pitch arena in Chennai.");
      setNewEdPricingMode("per_member");
      setNewEdFee(99);
      setNewEdMinSize(3);
      setNewEdMaxSize(4);
      setNewEdWhatsapp(`https://chat.whatsapp.com/invite/ugham-shepitch-chennai-e${nextNum}`);
      setNewEdSchedule("Registrations Open • Chennai Finale");
    } else if (series === "shepitch_coimbatore") {
      setNewEdTitle(`ShePitch Coimbatore Edition ${nextNum}`);
      setNewEdBadge(`COIMBATORE EDITION ${nextNum}`);
      setNewEdTagline("Women-led innovation challenge • Western TN");
      setNewEdDesc("Regional women-led startup & prototype challenge serving Coimbatore chapters.");
      setNewEdPricingMode("per_member");
      setNewEdFee(99);
      setNewEdMinSize(3);
      setNewEdMaxSize(4);
      setNewEdWhatsapp(`https://chat.whatsapp.com/invite/ugham-shepitch-coimbatore-e${nextNum}`);
      setNewEdSchedule("Registrations Open • Coimbatore Chapter");
    } else {
      setNewEdTitle(`HackPick Chennai Edition ${nextNum}`);
      setNewEdBadge(`CHENNAI EDITION ${nextNum} • NATIONAL HACKATHON`);
      setNewEdTagline(`IDEATE. DESIGN. BUILD. GET HIRED.`);
      setNewEdDesc("National-level industry problem-solving hackathon bridging academic knowledge and real-world prototypes.");
      setNewEdPricingMode("flat_team");
      setNewEdFee(299);
      setNewEdMinSize(2);
      setNewEdMaxSize(3);
      setNewEdWhatsapp(`https://chat.whatsapp.com/invite/ugham-hackpick-e${nextNum}`);
      setNewEdSchedule("Dec 8, 2026 – Jan 15, 2027 • Grand Finale Feb 27, 2027");
    }
  };

  const openEditEditionStudio = (ed: EventEditionRecord) => {
    setEditingSlug(ed.slug);
    setEditingRegistrationClosed(Boolean(ed.registrationClosed));
    setStudioSection("identity");
    setNewEdSeries(ed.series);
    setNewEdNumber(ed.editionNumber || 1);
    setNewEdTitle(ed.title);
    setNewEdBadge(ed.badgeText || "");
    setNewEdTagline(ed.tagline || "");
    setNewEdDesc(ed.description || "");
    setNewEdStatus(ed.status);
    setNewEdPricingMode(ed.pricingMode);
    setNewEdFee(ed.feeAmount);
    setNewEdMinSize(ed.teamSizeMin);
    setNewEdMaxSize(ed.teamSizeMax);
    setNewEdWhatsapp(ed.whatsappLink || "");
    setNewEdSchedule(ed.scheduleNote || "");
    setNewEdTracksText((ed.tracks || []).join(", "));
    setNewEdRequireDomain(ed.metadata?.requireDomain !== false);
    setNewEdDomainsText((ed.domains || []).join(", "));

    const meta = ed.metadata || {};
    const isSpEd = ed.series.includes("shepitch");
    setNewEdBannerImage(meta.bannerImage || (isSpEd ? "/assets/img/shepitch-banner-dummy.svg" : "/assets/img/hackpick-banner-dummy.svg"));
    setNewEdHighlights(
      (meta.quickHighlights && meta.quickHighlights.length > 0
        ? meta.quickHighlights
        : isSpEd
        ? ["National-Level Women's Competition", "Open to Women Students", "2 Pitch Categories", "3 Rounds of Competition", "₹60,000 Total Prize Pool"]
        : ["National-Level Competition", "3 Rounds of Innovation", "Top 100 Grand Finalists", "Cash Prizes Worth ₹90,000", "Stipend & Project Internships"]
      ).join("\n")
    );
    setNewEdAbout(
      meta.aboutText ||
        ed.description ||
        "Designed for aspiring student innovators and startup builders to validate problem statements, craft prototypes, and pitch before jury panels."
    );
    setNewEdHowItWorks(
      meta.howItWorks && meta.howItWorks.length > 0
        ? meta.howItWorks
        : [
            { step: "01", title: "Register Your Team", desc: "Lock your squad details and complete instant confirmation." },
            { step: "02", title: "Submit Concept / PPT", desc: "Upload your initial pitch deck or solution architecture." },
            { step: "03", title: "Prototype & Video", desc: "Shortlisted teams submit prototype design & walkthrough video." },
            { step: "04", title: "Grand Finale", desc: "Present live before jury panels, mentors & recruiters." },
          ]
    );
    setNewEdRounds(
      ed.rounds && ed.rounds.length > 0
        ? ed.rounds.map((r, idx) => ({
            ...r,
            shortDate:
              r.shortDate ||
              (ed.slug === "hackpick" ? ["Jan 22", "Feb 01", "Feb 27"][idx] || "" : ""),
          }))
        : [
            { roundNumber: 1, shortDate: "", title: "Idea & PPT Submission", description: "Submit concept deck using official format.", certificateNote: "Participation Certificate" },
            { roundNumber: 2, shortDate: "", title: "Prototype & Video Walkthrough", description: "Submit functional design and demo video.", certificateNote: "Appreciation Certificate" },
            { roundNumber: 3, shortDate: "", title: "Offline Grand Finale", description: "Live jury pitch and prototype demonstration.", certificateNote: "Winner & Finalist Honours" },
          ]
    );
    setNewEdEligibility(
      meta.eligibilityCriteria || (isSpEd ? "Open to women college students across India." : "Open to college students & innovators across India.")
    );
    setNewEdEvaluationText(
      (meta.evaluationCriteria && meta.evaluationCriteria.length > 0
        ? meta.evaluationCriteria.map((c) => `${c.param}: ${c.detail}`)
        : [
            "Innovation & Originality: Novelty and creative thinking",
            "Problem Relevance: Real-world impact and clarity",
            "Technical Feasibility: Practical architecture & build quality",
            "Presentation: Clear communication & Q&A confidence",
          ]
      ).join("\n")
    );
    setNewEdPrizeSummary(meta.prizeSummary || (isSpEd ? "₹60,000 Total Cash Prize Pool" : "₹90,000 Total Cash Prize Pool + Internships"));
    setNewEdPrizesList(
      meta.prizesList && meta.prizesList.length > 0
        ? meta.prizesList
        : isSpEd
        ? [
            { label: "1st Prize (Each Track)", amount: "₹12,000", note: "Cash Prize + Recognition Certificate" },
            { label: "2nd Prize (Each Track)", amount: "₹10,000", note: "Cash Prize + Recognition Certificate" },
            { label: "3rd Prize (Each Track)", amount: "₹8,000", note: "Cash Prize + Top 15 Product Internships" },
          ]
        : [
            { label: "1st Prize", amount: "₹20,000", note: "Cash Prize + Stipend Internship" },
            { label: "2nd Prize", amount: "₹15,000", note: "Cash Prize + Stipend Internship" },
            { label: "3rd Prize", amount: "₹10,000", note: "Cash Prize + Stipend Internship" },
          ]
    );
    setNewEdWhyText(
      (meta.whyEvent && meta.whyEvent.length > 0
        ? meta.whyEvent.map((w) => `${w.title}: ${w.desc}`)
        : [
            "Real Industry Exposure: Present before practicing engineers & founders",
            "Internship Fast-Tracks: Direct pathways to partner teams",
            "Portfolio Validation: Official verified certificates for every round",
          ]
      ).join("\n")
    );
    setNewEdTimelineText(
      (meta.timeline && meta.timeline.length > 0
        ? meta.timeline.map((t) => `${t.activity}: ${t.schedule}`)
        : [
            "Registrations Open: Currently Live",
            "Round 1 Submission: As Announced",
            "Round 2 Prototype Review: Shortlisted Squads",
            "Grand Finale: Offline Showcase",
          ]
      ).join("\n")
    );
    setNewEdCalendarDate(meta.calendarDate || "");
    setNewEdVenue(meta.venue || "");
    setNewEdRegWindow(meta.registrationWindow || ed.scheduleNote || "");
    setNewEdPartners(
      meta.partnersList && meta.partnersList.length > 0
        ? meta.partnersList.map((p) => ({ role: p.role, name: p.name, logoUrl: p.logoUrl || "/assets/img/u-logo.png" }))
        : [
            { role: "Organised By", name: "UGHAM Innovation", logoUrl: "/assets/img/u-logo.png" },
            { role: "Ecosystem Partner", name: "Altruisty Innovation", logoUrl: "/assets/img/partner-altruisty.png" },
            { role: "Campus Partner", name: "CampusX", logoUrl: "/assets/img/partner-campusx.png" },
          ]
    );
    setNewEdOrgName(meta.organizedBy?.name || (isSpEd ? "UGHAM Innovation OPC Private Limited" : "Altruisty Innovation Private Limited"));
    setNewEdOrgDesc(meta.organizedBy?.description || "Empowering students through innovation development, skill programs, industry connections & career opportunities.");
    setNewEdPastNote(meta.pastHighlightsNote || "Previous finale stages, prototype demos & mentor interactions");
    setNewEdPastImages(meta.pastImages && meta.pastImages.length > 0 ? meta.pastImages : ["/assets/img/event-1.jpg", "/assets/img/event-2.jpg", "/assets/img/final_photo_1.jpg"]);
    setNewEdContactPhone(meta.contactInfo?.phone || "+91 86678 39838");
    setNewEdContactEmail(meta.contactInfo?.email || "ughambusiness@gmail.com");
    setNewEdContactNote(meta.contactInfo?.collaborationNote || "Open for campus collaborations, sponsors & technical mentors.");
    setNewEdRegNotification(meta.regNotificationText || "");
    setNewEdRegMailNote(meta.regMailNote || "");
    setNewEdEnableWomensCategory(meta.enableWomensCategory !== false);
    setNewEdGuideBookUrl(meta.guideBookUrl || `/api/resources/doc?type=guidebook&event=${ed.slug}`);
    setNewEdBrochureUrl(meta.brochureUrl || `/api/resources/doc?type=brochure&event=${ed.slug}`);
    setNewEdRound1SamplePptUrl(meta.round1SamplePptUrl || `/api/resources/doc?type=round1-ppt&event=${ed.slug}`);
    setNewEdRound2SamplePptUrl(meta.round2SamplePptUrl || `/api/resources/doc?type=round2-ppt&event=${ed.slug}`);
    setNewEdRound2SampleVideoUrl(meta.round2SampleVideoUrl || "");
    setNewEdRound2VideoReqsText(
      (meta.round2VideoRequirements && meta.round2VideoRequirements.length > 0
        ? meta.round2VideoRequirements
        : [
            "Team Introduction & Selected Problem Statement (0:00 – 0:45)",
            "System Architecture & Tech Stack Design Walkthrough (0:45 – 2:00)",
            "Live Prototype Demonstration & Workflows (2:00 – 3:30)",
            "Real-World Scalability & Impact Summary (3:30 – 4:30)",
          ]
      ).join("\n")
    );
    setNewEdFinaleGuideUrl(meta.finaleGuideUrl || `/api/resources/doc?type=finale-guide&event=${ed.slug}`);
    setNewEdFinaleSamplePptUrl(meta.finaleSamplePptUrl || `/api/resources/doc?type=finale-ppt&event=${ed.slug}`);
    setNewEdCustomFields(meta.customFields || []);
    setShowCreateEditionForm(true);
  };

  const handleCreateNextEdition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEdTitle.trim()) return;
    setEditionSaving(true);
    try {
      const parsedHighlights = newEdHighlights
        .split(/\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      const parsedEvaluation = newEdEvaluationText
        .split("\n")
        .map((line) => {
          const [param, ...rest] = line.split(":");
          return { param: (param || "").trim(), detail: rest.join(":").trim() };
        })
        .filter((x) => x.param);
      const parsedWhy = newEdWhyText
        .split("\n")
        .map((line) => {
          const [title, ...rest] = line.split(":");
          return { title: (title || "").trim(), desc: rest.join(":").trim() };
        })
        .filter((x) => x.title);
      const parsedTimeline = newEdTimelineText
        .split("\n")
        .map((line) => {
          const [activity, ...rest] = line.split(":");
          return { activity: (activity || "").trim(), schedule: rest.join(":").trim() };
        })
        .filter((x) => x.activity);
      const parsedTracks = newEdTracksText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const parsedDomains = newEdRequireDomain
        ? newEdDomainsText
            .split(",")
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean)
        : [];

      const res = await fetch("/api/events/editions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: editingSlug || undefined,
          registrationClosed: editingSlug ? editingRegistrationClosed : false,
          series: newEdSeries,
          editionNumber: Number(newEdNumber),
          title: newEdTitle.trim(),
          badgeText: newEdBadge.trim(),
          tagline: newEdTagline.trim(),
          description: newEdDesc.trim(),
          status: newEdStatus,
          pricingMode: newEdPricingMode,
          feeAmount: Number(newEdFee),
          teamSizeMin: Number(newEdMinSize),
          teamSizeMax: Number(newEdMaxSize),
          tracks: parsedTracks,
          domains: parsedDomains,
          whatsappLink: newEdWhatsapp.trim(),
          scheduleNote: newEdSchedule.trim(),
          rounds: newEdRounds.map((r, i) => ({ ...r, roundNumber: i + 1 })),
          metadata: {
            bannerImage: newEdBannerImage.trim(),
            quickHighlights: parsedHighlights,
            aboutText: newEdAbout.trim(),
            howItWorks: newEdHowItWorks.filter((s) => s.title.trim()),
            eligibilityCriteria: newEdEligibility.trim(),
            evaluationCriteria: parsedEvaluation,
            prizeSummary: newEdPrizeSummary.trim(),
            prizesList: newEdPrizesList.filter((p) => p.label.trim()),
            whyEvent: parsedWhy,
            timeline: parsedTimeline,
            calendarDate: newEdCalendarDate.trim(),
            venue: newEdVenue.trim(),
            registrationWindow: newEdRegWindow.trim(),
            partnersList: newEdPartners.filter((p) => p.name.trim()),
            organizedBy: { name: newEdOrgName.trim(), description: newEdOrgDesc.trim(), logoUrl: "/assets/img/u-logo.png" },
            pastHighlightsNote: newEdPastNote.trim(),
            pastImages: newEdPastImages.filter(Boolean),
            contactInfo: {
              phone: newEdContactPhone.trim(),
              email: newEdContactEmail.trim(),
              collaborationNote: newEdContactNote.trim(),
            },
            regNotificationText: newEdRegNotification.trim(),
            regMailNote: newEdRegMailNote.trim(),
            requireDomain: newEdRequireDomain,
            enableWomensCategory: newEdEnableWomensCategory,
            guideBookUrl: newEdGuideBookUrl.trim(),
            brochureUrl: newEdBrochureUrl.trim(),
            round1SamplePptUrl: newEdRound1SamplePptUrl.trim(),
            round2SamplePptUrl: newEdRound2SamplePptUrl.trim(),
            round2SampleVideoUrl: newEdRound2SampleVideoUrl.trim(),
            round2VideoRequirements: newEdRound2VideoReqsText.split("\n").map((s) => s.trim()).filter(Boolean),
            finaleGuideUrl: newEdFinaleGuideUrl.trim(),
            finaleSamplePptUrl: newEdFinaleSamplePptUrl.trim(),
            customFields: newEdCustomFields.filter((f) => f.label.trim()),
          },
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.editions)) {
        setEditions(data.editions);
        setEditionMsg(
          editingSlug
            ? `${newEdTitle.trim()} details updated and synced to live site!`
            : `${newEdTitle.trim()} published (${newEdStatus.toUpperCase()}) with full custom layout & registration schema!`
        );
        setEditingSlug(null);
        setShowCreateEditionForm(false);
        setTimeout(() => setEditionMsg(""), 4500);
      } else {
        alert(data.error || "Failed to publish edition");
      }
    } catch (err) {
      console.error("Error creating event edition:", err);
    } finally {
      setEditionSaving(false);
    }
  };

  const handleUpdateEditionStatus = async (slug: string, status: "draft" | "active" | "upcoming" | "past") => {
    try {
      const res = await fetch("/api/events/editions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, status }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.editions)) {
        setEditions(data.editions);
        setEditionMsg(`Updated edition status to ${status.toUpperCase()}.`);
        setTimeout(() => setEditionMsg(""), 3000);
      }
    } catch (err) {
      console.error("Error updating edition status:", err);
    }
  };

  const handleLaunchNextEditionForSeries = (series: "shepitch_chennai" | "shepitch_coimbatore" | "hackpick") => {
    setEditingSlug(null);
    setEditingRegistrationClosed(false);
    setStudioSection("identity");
    applyEditionSeriesDefaults(series);
    setShowCreateEditionForm(true);
  };

  const handleBulkResendEventEmails = async (scope: string, onlyUnsent: boolean) => {
    try {
      const res = await fetch("/api/admin/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "resendPendingEventEmails",
          eventSlug: scope,
          onlyUnsent,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEmailSendSuccessMsg(
          data.sentCount > 0
            ? `Dispatched ${data.sentCount} credential email(s) for ${scope.replace(/_/g, " ")}.`
            : `All team emails for this event edition are already up to date.`
        );
        await fetchRegistrations();
        setTimeout(() => setEmailSendSuccessMsg(""), 4500);
      } else {
        alert(data.error || "Bulk resend failed.");
      }
    } catch (err: any) {
      alert(err.message || "Failed to connect for bulk resend.");
    }
  };

  const handleAddCollegeDirect = async (name: string) => {
    if (!name.trim()) return;
    try {
      const res = await fetch("/api/admin/colleges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.colleges)) {
        setColleges(data.colleges);
        setCollegeMessage(`"${name.trim()}" added to colleges directory.`);
        setTimeout(() => setCollegeMessage(""), 3500);
      }
    } catch (err) {
      console.error("Failed to add college:", err);
    }
  };

  const handleSaveCollegeCredentialDirect = async (payload: {
    collegeName: string;
    username: string;
    password: string;
  }) => {
    try {
      const res = await fetch("/api/admin/colleges/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.credentials)) {
        setCollegeCredentials(data.credentials);
        setManualCredMsg(`Portal credentials saved for ${payload.collegeName}.`);
        setTimeout(() => setManualCredMsg(""), 3500);
      } else {
        alert(data.error || "Failed to save college credentials");
      }
    } catch (err) {
      console.error("Error saving college credentials:", err);
    }
  };

  const handleToggleEditionRegistration = async (slug: string, closed: boolean) => {
    try {
      const res = await fetch("/api/events/editions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, registrationClosed: closed }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.editions)) {
        setEditions(data.editions);
        setEditionMsg(
          closed
            ? "Registrations stopped for this event. Public registration is now blocked."
            : "Registrations reopened for this event."
        );
        setTimeout(() => setEditionMsg(""), 3500);
      }
    } catch (err) {
      console.error("Error toggling edition registration:", err);
    }
  };

  const handleUpdateTeamStatus = async (
    teamId: string,
    updates: {
      round_status?: string;
      internship_selected?: boolean;
      internship_reason?: string;
      jury_feedback?: string;
      is_past_event?: boolean;
      certificate_issued?: boolean;
      certificate_title?: string;
      certificate_issued_at?: string;
    }
  ) => {
    setUpdatingTeamId(teamId);
    try {
      const res = await fetch("/api/admin/registrations/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: teamId, ...updates }),
      });
      const data = await res.json();
      if (data.success) {
        setRegistrations((prev) =>
          prev.map((r) => (r.id === teamId ? { ...r, ...updates } : r))
        );
      }
    } catch (err) {
      console.error("Error updating team status:", err);
    } finally {
      setUpdatingTeamId(null);
    }
  };

  // Fetch SMTP status & configuration
  const fetchSmtpStatus = async () => {
    setCheckingSmtp(true);
    try {
      const res = await fetch("/api/admin/test-email");
      const data = await res.json();
      setSmtpInfo(data);
    } catch (err) {
      console.error("Error fetching SMTP status:", err);
    } finally {
      setCheckingSmtp(false);
    }
  };

  // Send interactive test email
  const handleSendTestEmail = async (type: "ping" | "otp" | "registration") => {
    if (!testRecipient.trim() || !testRecipient.includes("@")) {
      alert("Please enter a valid recipient email address (e.g. your personal Gmail).");
      return;
    }
    setSendingTest(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientEmail: testRecipient.trim(),
          to: testRecipient.trim(),
          testType: type,
          type,
        }),
      });
      const data = await res.json();
      setTestResult(data);
      // Automatically refresh SMTP status after sending
      fetchSmtpStatus();
    } catch (err: any) {
      setTestResult({ success: false, error: err.message || "Request failed" });
    } finally {
      setSendingTest(false);
    }
  };

  const handleSaveWhatsappLink = async (ed: EventEditionRecord) => {
    const newUrl = (whatsappDrafts[ed.slug] ?? ed.whatsappLink ?? "").trim();
    if (!newUrl) return;
    setSavingWhatsappSlug(ed.slug);
    try {
      const res = await fetch("/api/events/editions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...ed,
          whatsappLink: newUrl,
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.editions)) {
        setEditions(data.editions);
        setWhatsappSavedMsg(`Updated WhatsApp group link for ${ed.title} — synced to Student Portal!`);
        setTimeout(() => setWhatsappSavedMsg(""), 3500);
      }
    } catch (err) {
      console.error("Failed saving WhatsApp link:", err);
    } finally {
      setSavingWhatsappSlug(null);
    }
  };

  const handleConfirmWarningDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (warningSelectedIds.length === 0) return;
    setWarningDeleting(true);
    setWarningError("");

    try {
      const res = await fetch("/api/admin/warning-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: warningSubTab,
          ids: warningSelectedIds,
          password: warningPasswordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setWarningError(data.error || "Verification failed.");
        return;
      }

      setWarningSuccess(data.message || "Selected records deleted.");
      setWarningSelectedIds([]);
      setWarningPasswordInput("");
      setShowWarningPasswordModal(false);
      await refreshAllData();
      setTimeout(() => setWarningSuccess(""), 4000);
    } catch (err: any) {
      setWarningError(err.message || "Failed to execute deletion.");
    } finally {
      setWarningDeleting(false);
    }
  };

  const refreshAllData = async () => {
    try {
      const [regRes, colRes, credRes, smtpRes, edRes, juryRes, supRes] = await Promise.all([
        fetch("/api/admin/registrations"),
        fetch("/api/admin/colleges"),
        fetch("/api/admin/colleges/credentials"),
        fetch("/api/admin/test-email"),
        fetch("/api/events/editions"),
        fetch("/api/admin/juries"),
        fetch("/api/support-queries"),
      ]);
      const [regData, colData, credData, smtpData, edData, juryData, supData] = await Promise.all([
        regRes.json().catch(() => null),
        colRes.json().catch(() => null),
        credRes.json().catch(() => null),
        smtpRes.json().catch(() => null),
        edRes.json().catch(() => null),
        juryRes.json().catch(() => null),
        supRes.json().catch(() => null),
      ]);
      if (regData?.registrations) setRegistrations(regData.registrations);
      if (regData?.databaseStatus) setDbStatus(regData.databaseStatus);
      if (colData?.success && Array.isArray(colData.colleges)) setColleges(colData.colleges);
      if (credData?.success && Array.isArray(credData.credentials)) setCollegeCredentials(credData.credentials);
      if (smtpData) setSmtpInfo(smtpData);
      if (edData?.success && Array.isArray(edData.editions)) setEditions(edData.editions);
      if (juryData?.success && Array.isArray(juryData.juries)) setJuries(juryData.juries);
      if (supData?.success && Array.isArray(supData.queries)) setSupportQueries(supData.queries);
    } catch {
      // background refresh error ignored
    }
  };

  useEffect(() => {
    const saved = sessionStorage.getItem("ugham_admin_auth");
    if (saved === "true") {
      setIsAuthenticated(true);
    }
    fetchRegistrations();
    fetchColleges();
    fetchCollegeCredentials();
    fetchSmtpStatus();
    fetchEditions();
    fetchSupportQueries();
    fetchJuries();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsAuthenticated(true);
        sessionStorage.setItem("ugham_admin_auth", "true");
        setAuthError("");
      } else {
        setAuthError(data.error || "Invalid admin access key.");
      }
    } catch {
      setAuthError("Unable to verify admin access key right now.");
    }
  };

  const handleLogout = () => {
    fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    sessionStorage.removeItem("ugham_admin_auth");
    setIsAuthenticated(false);
    setPasswordInput("");
  };

  // Add college
  const handleAddCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollegeInput.trim()) return;

    try {
      const res = await fetch("/api/admin/colleges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCollegeInput.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setColleges(data.colleges);
        setNewCollegeInput("");
        setCollegeMessage("College added successfully and synced to Events Hub!");
        setTimeout(() => setCollegeMessage(""), 4000);
      } else {
        setCollegeMessage(data.error || "Failed to add college");
      }
    } catch (err: any) {
      setCollegeMessage(err.message || "Failed to add college");
    }
  };

  // Delete college
  const handleDeleteCollege = async (name: string) => {
    if (!confirm(`Are you sure you want to remove "${name}" from the registration list?`)) return;

    try {
      const res = await fetch(`/api/admin/colleges?name=${encodeURIComponent(name)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setColleges(data.colleges);
        setCollegeMessage(`"${name}" removed from options.`);
        setTimeout(() => setCollegeMessage(""), 4000);
      }
    } catch (err) {
      console.error("Error deleting college:", err);
    }
  };

  const formatEventName = (raw: string) => {
    const matched = editions.find((e) => e.slug === raw);
    if (matched) return matched.title;
    if (raw === "shepitch_coimbatore") return "ShePitch Coimbatore Edition";
    if (raw === "shepitch_chennai" || raw === "shepitch") return "ShePitch Chennai Edition 2";
    if (raw === "hackpick") return "HackPick Chennai Edition";
    if (raw.startsWith("shepitch_chennai_edition_")) {
      return `ShePitch Chennai Edition ${raw.replace("shepitch_chennai_edition_", "")}`;
    }
    if (raw.startsWith("shepitch_coimbatore_edition_")) {
      return `ShePitch Coimbatore Edition ${raw.replace("shepitch_coimbatore_edition_", "")}`;
    }
    if (raw.startsWith("hackpick_edition_")) {
      return `HackPick Chennai Edition ${raw.replace("hackpick_edition_", "")}`;
    }
    return raw.replace(/_/g, " ");
  };

  const getSeriesDisplayTitle = (series: "shepitch_chennai" | "shepitch_coimbatore" | "hackpick") => {
    const matched = editions
      .filter((e) => e.series === series || matchesEventSeries(e.slug, series))
      .sort((a, b) => (b.editionNumber || 0) - (a.editionNumber || 0));
    const best =
      matched.find((e) => e.status === "active") ||
      matched.find((e) => e.status === "draft" || e.status === "upcoming") ||
      matched[0];
    if (best) return best.title;
    if (series === "hackpick") return "HackPick Chennai Edition";
    if (series === "shepitch_chennai") return "ShePitch Chennai Edition 2";
    return "ShePitch Coimbatore Edition";
  };

  const currentHackPickTitle = getSeriesDisplayTitle("hackpick");
  const currentShePitchChennaiTitle = getSeriesDisplayTitle("shepitch_chennai");
  const currentShePitchCoimbatoreTitle = getSeriesDisplayTitle("shepitch_coimbatore");

  // Isolate testing sandbox registrations (UGH-TEST-*) when toggled OFF
  const testingCount = useMemo(
    () => registrations.filter((r) => r.id.startsWith("UGH-TEST-")).length,
    [registrations]
  );

  const visibleRegistrations = useMemo(
    () => (showTestingData ? registrations : registrations.filter((r) => !r.id.startsWith("UGH-TEST-"))),
    [registrations, showTestingData]
  );

  // Filter registrations
  const filteredList = visibleRegistrations.filter((reg) => {
    const matchesFilter =
      filterEvent === "all" ||
      reg.event_name === filterEvent ||
      (filterEvent === "shepitch_chennai" && (reg.event_name === "shepitch_chennai" || reg.event_name === "shepitch"));
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      reg.id.toLowerCase().includes(q) ||
      reg.team_name.toLowerCase().includes(q) ||
      reg.leader_name.toLowerCase().includes(q) ||
      reg.leader_email.toLowerCase().includes(q) ||
      reg.college_name.toLowerCase().includes(q) ||
      reg.domain.toLowerCase().includes(q) ||
      (reg.members && reg.members.some((m) => m.email.toLowerCase().includes(q)));

    return matchesFilter && matchesSearch;
  });

  // Filtered colleges list
  const filteredColleges = colleges.filter((c) =>
    c.toLowerCase().includes(collegeSearch.toLowerCase())
  );

  // Analytics totals
  const totalRegistrations = visibleRegistrations.length;
  const totalRevenue = visibleRegistrations.reduce((acc, r) => acc + (r.amount_paid || 0), 0);
  const totalParticipants = visibleRegistrations.reduce((acc, r) => acc + (r.team_size || 0), 0);
  const shepitchChennaiCount = visibleRegistrations.filter(
    (r) => r.event_name === "shepitch_chennai" || r.event_name === "shepitch"
  ).length;
  const shepitchCoimbatoreCount = visibleRegistrations.filter(
    (r) => r.event_name === "shepitch_coimbatore"
  ).length;
  const hackpickCount = visibleRegistrations.filter((r) => r.event_name === "hackpick").length;

  const shepitchChennaiRevenue = visibleRegistrations
    .filter((r) => r.event_name === "shepitch_chennai" || r.event_name === "shepitch")
    .reduce((acc, r) => acc + (r.amount_paid || 0), 0);
  const shepitchCoimbatoreRevenue = visibleRegistrations
    .filter((r) => r.event_name === "shepitch_coimbatore")
    .reduce((acc, r) => acc + (r.amount_paid || 0), 0);
  const hackpickRevenue = visibleRegistrations
    .filter((r) => r.event_name === "hackpick")
    .reduce((acc, r) => acc + (r.amount_paid || 0), 0);

  // Participating Colleges derived in real-time from registered students/teams
  const participatingColleges = useMemo(() => {
    const map = new Map<
      string,
      {
        collegeName: string;
        teams: RegistrationRecord[];
        studentsCount: number;
        revenue: number;
        events: Set<string>;
      }
    >();

    visibleRegistrations.forEach((r) => {
      const rawName = (r.college_name || "").trim();
      if (!rawName) return;
      const key = rawName.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          collegeName: rawName,
          teams: [],
          studentsCount: 0,
          revenue: 0,
          events: new Set(),
        });
      }
      const item = map.get(key)!;
      item.teams.push(r);
      item.studentsCount += r.team_size || 0;
      item.revenue += r.amount_paid || 0;
      item.events.add(r.event_name);
    });

    return Array.from(map.values()).sort((a, b) => b.teams.length - a.teams.length);
  }, [visibleRegistrations]);

  // Filtered participating colleges (by event filter + search across college, team, or student)
  const filteredParticipatingColleges = useMemo(() => {
    const q = collegeSearch.trim().toLowerCase();
    return participatingColleges.filter((c) => {
      const matchesEvent =
        collegeFilterEvent === "all" ||
        (collegeFilterEvent === "shepitch_chennai" && (c.events.has("shepitch_chennai") || c.events.has("shepitch"))) ||
        c.events.has(collegeFilterEvent);
      if (!matchesEvent) return false;
      if (!q) return true;
      if (c.collegeName.toLowerCase().includes(q)) return true;
      return c.teams.some(
        (t) =>
          t.team_name.toLowerCase().includes(q) ||
          t.leader_name.toLowerCase().includes(q) ||
          t.leader_email.toLowerCase().includes(q) ||
          (t.members && t.members.some((m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)))
      );
    });
  }, [participatingColleges, collegeSearch, collegeFilterEvent]);

  // All unique available colleges (registered institutions + configured list)
  const availableCollegeOptions = useMemo(() => {
    const set = new Set<string>();
    participatingColleges.forEach((c) => set.add(c.collegeName));
    colleges.forEach((c) => set.add(c));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [participatingColleges, colleges]);

  const filteredCredentials = useMemo(() => {
    const q = credSearchQuery.trim().toLowerCase();
    if (!q) return collegeCredentials;
    return collegeCredentials.filter(
      (c) =>
        c.collegeName.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q)
    );
  }, [collegeCredentials, credSearchQuery]);

  // Filtered payments list
  const filteredPayments = visibleRegistrations.filter((reg) => {
    const matchesFilter =
      paymentsFilterEvent === "all" ||
      reg.event_name === paymentsFilterEvent ||
      (paymentsFilterEvent === "shepitch_chennai" && (reg.event_name === "shepitch_chennai" || reg.event_name === "shepitch"));
    const q = paymentsSearchQuery.toLowerCase();
    const matchesSearch =
      reg.id.toLowerCase().includes(q) ||
      reg.team_name.toLowerCase().includes(q) ||
      reg.leader_name.toLowerCase().includes(q) ||
      reg.leader_email.toLowerCase().includes(q) ||
      reg.college_name.toLowerCase().includes(q) ||
      reg.payment_id.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const filteredPaymentsRevenue = filteredPayments.reduce((acc, r) => acc + (r.amount_paid || 0), 0);

  // 1. Export Overview & Executive Metrics Report
  const handleExportOverviewReport = () => {
    const kpiRows = [
      { Metric: "Total Squad Registrations", Value: totalRegistrations, Unit: "Teams" },
      { Metric: "Total Revenue Collected", Value: totalRevenue, Unit: "INR (₹)" },
      { Metric: "ShePitch Chennai Edition 2 Squads", Value: shepitchChennaiCount, Unit: "Teams (@ ₹99/member)" },
      { Metric: "ShePitch Chennai Revenue", Value: shepitchChennaiRevenue, Unit: "INR (₹)" },
      { Metric: "ShePitch Coimbatore Edition Squads", Value: shepitchCoimbatoreCount, Unit: "Teams (@ ₹99/member)" },
      { Metric: "ShePitch Coimbatore Revenue", Value: shepitchCoimbatoreRevenue, Unit: "INR (₹)" },
      { Metric: "HackPick 2026 Registered Teams", Value: hackpickCount, Unit: "Teams (@ ₹199 flat)" },
      { Metric: "HackPick Revenue Collected", Value: hackpickRevenue, Unit: "INR (₹)" },
      { Metric: "Total Student Participants", Value: totalParticipants, Unit: "Students" },
      { Metric: "Participating Colleges Enrolled", Value: participatingColleges.length, Unit: "Institutions" },
      { Metric: "Total Emails Dispatched", Value: `${totalSentEmails}/${totalProcessedEmails}`, Unit: "Member Credentials" },
      { Metric: "Database Engine", Value: dbStatus?.connected ? "Aiven Cloud PostgreSQL Live" : "Safe Local Storage", Unit: dbStatus?.host || "PostgreSQL" },
      { Metric: "Brevo Transactional Relay", Value: smtpInfo?.connected ? "Domain Authenticated" : "Verified Relay", Unit: "events@ugham.com" },
      { Metric: "Report Generated On", Value: new Date().toLocaleString(), Unit: "Timestamp" },
    ];

    const collegeBreakdown = participatingColleges.map((col) => {
      return {
        "College / Institution": col.collegeName,
        "Total Squads Registered": col.teams.length,
        "Total Students Enrolled": col.studentsCount,
        "Revenue Generated (INR)": col.revenue,
      };
    });

    const workbook = XLSX.utils.book_new();
    const wsKpi = XLSX.utils.json_to_sheet(kpiRows);
    wsKpi["!cols"] = [{ wch: 36 }, { wch: 26 }, { wch: 24 }];
    XLSX.utils.book_append_sheet(workbook, wsKpi, "Executive Metrics");

    const wsCollege = XLSX.utils.json_to_sheet(collegeBreakdown);
    wsCollege["!cols"] = [{ wch: 38 }, { wch: 24 }, { wch: 22 }, { wch: 24 }];
    XLSX.utils.book_append_sheet(workbook, wsCollege, "College Breakdown");

    XLSX.writeFile(workbook, `Ugham_Executive_Overview_Report_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  // 2. Export Registrations Report
  const handleExportRegistrationsReport = () => {
    if (visibleRegistrations.length === 0) {
      alert("No registration records available to export.");
      return;
    }
    const excelRows = visibleRegistrations.map((r, idx) => ({
      "S.No": idx + 1,
      "Registration ID": r.id,
      "Event Name": formatEventName(r.event_name),
      "Track / Category": r.track || "Standard Sprint",
      Domain: r.domain,
      "Team Name": r.team_name,
      "College / Institution": r.college_name,
      Department: r.department,
      "Year of Study": r.year_of_study,
      "Team Leader": r.leader_name,
      "Leader Email": r.leader_email,
      "Mobile / WhatsApp": r.mobile,
      "Team Size": r.team_size,
      "Amount Paid (INR)": r.amount_paid,
      "Payment ID": r.payment_id,
      "Round Status": r.round_status || "Round 1 (In Review)",
      "Internship Selected": r.internship_selected ? "Yes" : "No",
      "Jury Feedback": r.jury_feedback || "None",
      "Member Details": r.members?.map((m) => `${m.name} (${m.role || "Member"}: ${m.email})`).join("; ") || "",
      "Email Dispatch Status": r.email_status?.toUpperCase() || "SENT",
      "Registered Timestamp": new Date(r.created_at).toLocaleString(),
    }));
    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Event Registrations");
    worksheet["!cols"] = Object.keys(excelRows[0] || {}).map(() => ({ wch: 22 }));
    XLSX.writeFile(workbook, `Ugham_Event_Registrations_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  // 3. Export Payments Ledger Report
  const handleExportPaymentsReport = () => {
    if (visibleRegistrations.length === 0) {
      alert("No payment records recorded yet to export.");
      return;
    }
    const paymentRows: any[] = visibleRegistrations.map((r, idx) => ({
      "S.No": idx + 1,
      "Payment Reference ID": r.payment_id,
      "Event Name": formatEventName(r.event_name),
      "Track / Category": r.track || "Deep-Tech Sprint",
      "Team Name": r.team_name,
      "College / Institution": r.college_name,
      "Team Leader": r.leader_name,
      "Leader Email": r.leader_email,
      "Mobile Contact": r.mobile,
      "Squad Size": `${r.team_size} Members`,
      "Amount Paid (INR)": r.amount_paid,
      "Payment Gateway": "Razorpay (Online)",
      "Payment Status": "Captured & Verified",
      "Registration Date & Time": new Date(r.created_at).toLocaleString(),
    }));

    // Append summary total
    paymentRows.push({
      "S.No": "TOTAL",
      "Payment Reference ID": `${visibleRegistrations.length} Transactions`,
      "Event Name": `ShePitch Chennai: ₹${shepitchChennaiRevenue} | ShePitch Coimbatore: ₹${shepitchCoimbatoreRevenue} | HackPick: ₹${hackpickRevenue}`,
      "Track / Category": "-",
      "Team Name": "-",
      "College / Institution": "-",
      "Team Leader": "-",
      "Leader Email": "-",
      "Mobile Contact": "-",
      "Squad Size": `${totalParticipants} Students`,
      "Amount Paid (INR)": totalRevenue,
      "Payment Gateway": "Razorpay Live",
      "Payment Status": "100% Reconciled",
      "Registration Date & Time": new Date().toLocaleString(),
    });

    const worksheet = XLSX.utils.json_to_sheet(paymentRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Payments Ledger");
    worksheet["!cols"] = Object.keys(paymentRows[0] || {}).map(() => ({ wch: 24 }));
    XLSX.writeFile(workbook, `Ugham_Payments_Ledger_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  // 4. Export Colleges Report
  const handleExportCollegesReport = () => {
    if (participatingColleges.length === 0) {
      alert("No participating institutions recorded yet.");
      return;
    }
    const collegeRows = participatingColleges.map((col, idx) => {
      const cred = collegeCredentials.find((c) => c.collegeName.toLowerCase() === col.collegeName.toLowerCase());
      return {
        "S.No": idx + 1,
        "College / Institution Name": col.collegeName,
        "Registered Teams Count": col.teams.length,
        "Total Students Enrolled": col.studentsCount,
        "Revenue Generated (INR)": col.revenue,
        "Participating Arenas": Array.from(col.events).map((e: any) => formatEventName(e)).join(", "),
        "Portal Username": cred ? cred.username : "Not Set",
        "Portal Password": cred ? cred.password : "Not Set",
        "Portal Status": cred ? "Active Credentials" : "Needs Credentials",
        "Last Verified Date": new Date().toLocaleDateString(),
      };
    });
    const worksheet = XLSX.utils.json_to_sheet(collegeRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Colleges Directory");
    worksheet["!cols"] = Object.keys(collegeRows[0] || {}).map(() => ({ wch: 28 }));
    XLSX.writeFile(workbook, `Ugham_Colleges_Report_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  // 5. Export Email Transmission Logs Report
  const handleExportEmailsReport = () => {
    if (allDispatchedEmails.length === 0) {
      alert("No email transmission logs available.");
      return;
    }
    const emailRows = allDispatchedEmails.map((e, idx) => ({
      "S.No": idx + 1,
      "Recipient Name": e.memberName,
      "Recipient Email (Username)": e.memberEmail,
      "Role": e.role,
      "Team Name": e.teamName,
      "Event Name": formatEventName(e.eventName),
      "Track": e.track || "Sprint",
      "Email Template": "Official Squad Confirmation & Credentials",
      "Transmission Status": e.status.toUpperCase(),
      "Dispatched Date & Time": new Date(e.createdAt).toLocaleString(),
      "Relay Host": "smtp-relay.brevo.com:587 (STARTTLS)",
      "Sender Identity": "UGHAM Events <events@ugham.com>",
    }));
    const worksheet = XLSX.utils.json_to_sheet(emailRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Email Transmission Logs");
    worksheet["!cols"] = Object.keys(emailRows[0] || {}).map(() => ({ wch: 26 }));
    XLSX.writeFile(workbook, `Ugham_Email_Transmission_Logs_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  // Alias for global export button
  const handleExportExcel = handleExportRegistrationsReport;

  const handleResendEmail = async (regId: string) => {
    setResendingId(regId);
    try {
      const res = await fetch("/api/admin/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationId: regId, action: "resendEmail" }),
      });
      const data = await res.json();
      if (data.success) {
        setRegistrations((prev) =>
          prev.map((item) => (item.id === regId ? { ...item, email_status: data.status } : item))
        );
      }
    } catch (err) {
      console.error("Resend error:", err);
    } finally {
      setResendingId(null);
    }
  };

  // Flatten ONLY real squad participant emails for the "Emails Sent" monitor (never include UGH-TEST-* testing data)
  const registrationEmails = registrations
    .filter((reg) => !reg.id.startsWith("UGH-TEST-"))
    .flatMap((reg) =>
      (reg.members || []).map((m) => ({
        registrationId: reg.id,
        memberName: m.name,
        memberEmail: m.email,
        role: m.role || "Member",
        teamName: reg.team_name,
        eventName: reg.event_name,
        track: reg.track,
        status: reg.email_status || "sent",
        createdAt: reg.created_at,
      }))
    );

  // Real-time dispatched emails list & accurate counts (never hardcoded or inflated)
  const brevoDispatchedList = (smtpInfo?.dispatchedEmails || []).map((d: any) => ({
    dispatchId: d.id,
    registrationId: d.registrationId || "BREVO-RELAY",
    memberName: d.recipientName || d.recipientEmail.split("@")[0],
    memberEmail: d.recipientEmail,
    role: d.type || "Participant",
    teamName: d.teamName || "UGHAM Events",
    eventName: d.eventName || "Brevo Delivery",
    track: d.subject || "Domain Notice",
    status: d.status || "sent",
    createdAt: d.timestamp,
  }));

  const allDispatchedEmails = registrationEmails;

  const totalSentEmails = allDispatchedEmails.filter((e) => e.status === "sent").length;
  const totalProcessedEmails = allDispatchedEmails.length;
  const totalPendingEmails = allDispatchedEmails.filter(
    (e) => e.status === "pending" || e.status === "sending"
  ).length;
  const totalFailedEmails = allDispatchedEmails.filter((e) => e.status === "failed").length;

  // Single member email resend handler
  const handleResendSingleEmail = async (registrationId: string, memberEmail: string) => {
    setResendingEmail(memberEmail);
    try {
      const res = await fetch("/api/admin/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "resendMemberEmail",
          registrationId,
          memberEmail,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEmailSendSuccessMsg(`Confirmation email successfully delivered to ${memberEmail}`);
        setRegistrations((prev) =>
          prev.map((item) =>
            item.id === registrationId ? { ...item, email_status: "sent" } : item
          )
        );
        setTimeout(() => setEmailSendSuccessMsg(""), 4000);
      } else {
        alert(data.error || "Failed to dispatch email");
      }
    } catch (err: any) {
      alert(err.message || "Failed to connect to server");
    } finally {
      setResendingEmail(null);
    }
  };

  // Filtered dispatched emails for Emails Sent Monitor
  const filteredDispatchedEmails = allDispatchedEmails.filter((item) => {
    const matchesStatus =
      emailFilterStatus === "all" ||
      (emailFilterStatus === "sent" && item.status === "sent") ||
      (emailFilterStatus === "pending" && (item.status === "pending" || item.status === "sending")) ||
      (emailFilterStatus === "failed" && item.status === "failed");

    const q = emailSearchQuery.toLowerCase();
    const matchesSearch =
      item.memberName.toLowerCase().includes(q) ||
      item.memberEmail.toLowerCase().includes(q) ||
      item.teamName.toLowerCase().includes(q) ||
      item.eventName.toLowerCase().includes(q);

    return matchesStatus && matchesSearch;
  });

  // Slices for 5 items per page across all listing areas
  const paginatedRegistrations = filteredList.slice(
    (registrationsPage - 1) * PAGE_SIZE,
    registrationsPage * PAGE_SIZE
  );

  const paginatedPayments = filteredPayments.slice(
    (paymentsPage - 1) * PAGE_SIZE,
    paymentsPage * PAGE_SIZE
  );

  const paginatedColleges = filteredParticipatingColleges.slice(
    (collegesPage - 1) * PAGE_SIZE,
    collegesPage * PAGE_SIZE
  );

  const paginatedCredentials = filteredCredentials.slice(
    (credentialsPage - 1) * PAGE_SIZE,
    credentialsPage * PAGE_SIZE
  );

  const paginatedEmails = filteredDispatchedEmails.slice(
    (emailsPage - 1) * PAGE_SIZE,
    emailsPage * PAGE_SIZE
  );

  // Login Gate (2-column desktop view matching Portal Login + bottom-border input + Uiverse button)
  if (!isAuthenticated) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "136px 20px 64px",
          background: "linear-gradient(135deg, #f8fafc 0%, #f3e8ff 50%, #eef2ff 100%)",
          position: "relative",
        }}
      >
        <div className="login-two-col-shell">
          {/* Left Column: Admin Command Brand Panel */}
          <div className="login-two-col-brand">
            <div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "10px 18px",
                  borderRadius: "14px",
                  background: "#ffffff",
                  marginBottom: "28px",
                }}
              >
                <img
                  src="/assets/img/logo.png"
                  alt="UGHAM Logo"
                  style={{ height: "42px", width: "auto", objectFit: "contain" }}
                />
              </div>

              <h1
                style={{
                  fontSize: "clamp(28px, 3.6vw, 38px)",
                  fontWeight: 900,
                  color: "#ffffff",
                  margin: "0 0 14px 0",
                  letterSpacing: "-0.02em",
                  lineHeight: 1.15,
                  fontFamily: "'Outfit', sans-serif",
                }}
              >
                MyAdmin Executive Gate
              </h1>
              <p
                style={{
                  color: "rgba(255,255,255,0.84)",
                  fontSize: "15px",
                  margin: 0,
                  lineHeight: 1.65,
                  fontFamily: "'Inter', sans-serif",
                }}
              >
                Manage live competition workspaces for HackPick and ShePitch editions, track payments, verify squads, configure juries, and publish edition updates in real time.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", borderTop: "1px solid rgba(255,255,255,0.16)", paddingTop: "22px" }}>
              {[
                "HackPick & ShePitch full-lifecycle edition controls",
                "Real-time team round progression, email relay & juries",
                "Feedback, review desk, support tickets & Excel exports",
              ].map((item) => (
                <div key={item} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13.5px", color: "#e9d5ff", fontWeight: 600 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f0abfc" strokeWidth="2.6" style={{ flexShrink: 0 }}>
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Clean Bottom-Border Passkey Form */}
          <div className="login-two-col-form">
            <div style={{ marginBottom: "28px" }}>
              <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", color: "#7C3AED", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                Authorized Access Only
              </span>
              <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                Unlock Admin Desk
              </h2>
            </div>

            {authError && (
              <div
                style={{
                  color: "#dc2626",
                  background: "#fef2f2",
                  border: "1.5px solid #fecaca",
                  padding: "12px 16px",
                  borderRadius: "10px",
                  fontSize: "13px",
                  fontWeight: 700,
                  marginBottom: "20px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                  <label style={{ fontSize: "11.5px", fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Admin Passkey *
                  </label>
                  <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 600 }}>Case sensitive</span>
                </div>
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <span style={{ position: "absolute", left: "2px", color: "#94a3b8", display: "flex", pointerEvents: "none" }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                  </span>
                  <input
                    type={showAdminPassword ? "text" : "password"}
                    placeholder="Enter admin password..."
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    required
                    className="login-bottom-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword((v) => !v)}
                    style={{
                      position: "absolute",
                      right: "4px",
                      background: "transparent",
                      border: "none",
                      color: "#94a3b8",
                      cursor: "pointer",
                      padding: "6px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    aria-label={showAdminPassword ? "Hide password" : "Show password"}
                  >
                    {showAdminPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Adapted Uiverse Button by adamgiebl */}
              <button type="submit" className="ugham-io-button">
                <span>Unlock Admin Desk</span>
                <div className="ugham-io-icon">
                  <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M0 0h24v24H0z" fill="none"></path>
                    <path d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z" fill="currentColor"></path>
                  </svg>
                </div>
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        paddingTop: "140px",
        minHeight: "100vh",
        background: "#f8fafc",
      }}
    >
      <div className="container" style={{ maxWidth: "1360px", padding: "0 24px 80px" }}>
        {/* Main Dashboard Wrapper with Responsive Sidebar Layout */}
        <div className="admin-dashboard-layout">
          {/* ── DESKTOP SIDEBAR (HIDDEN ON MOBILE VIEW) ── */}
          <aside className="admin-sidebar">
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px", paddingBottom: "14px", borderBottom: "1px solid #f1f5f9" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "8px",
                  background: "#000000",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 900,
                  fontSize: "15px",
                }}
              >
                U
              </div>
              <div>
                <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", letterSpacing: "0.5px" }}>
                  ADMIN DESK
                </div>
                <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>
                  {activeTab === "brevo-db"
                    ? "Brevo & Database"
                    : activeTab === "support-queries"
                    ? "SUPPORT DESK"
                    : activeTab === "feedback"
                    ? "FEEDBACK DESK"
                    : activeTab === "reviews"
                    ? "REVIEWS DESK"
                    : activeTab === "volunteers"
                    ? "VOLUNTEER LOGINS"
                    : activeTab === "shepitch"
                    ? "SHEPITCH"
                    : activeTab === "hackpick"
                    ? "HACKPICK"
                    : activeTab.toUpperCase()}
                </div>
              </div>
            </div>

            {/* Sidebar Navigation */}
            <nav className="admin-sidebar-nav">
              {/* Menu 1: Overview & Metrics */}
              <button
                type="button"
                onClick={() => setActiveTab("overview")}
                className={`admin-nav-item ${activeTab === "overview" ? "active" : ""}`}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="7" height="7"></rect>
                    <rect x="14" y="3" width="7" height="7"></rect>
                    <rect x="14" y="14" width="7" height="7"></rect>
                    <rect x="3" y="14" width="7" height="7"></rect>
                  </svg>
                  <span>Overview &amp; Metrics</span>
                </div>
              </button>

              {/* Menu 2: HackPick First (strictly HackPick menu label) */}
              <button
                type="button"
                onClick={() => setActiveTab("hackpick")}
                className={`admin-nav-item ${activeTab === "hackpick" ? "active" : ""}`}
                style={
                  activeTab === "hackpick"
                    ? { background: "rgba(37, 99, 235, 0.1)", color: "#2563EB", borderColor: "rgba(37, 99, 235, 0.35)" }
                    : undefined
                }
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px", textAlign: "left" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                    <path d="M2 17l10 5 10-5"></path>
                    <path d="M2 12l10 5 10-5"></path>
                  </svg>
                  <span style={{ fontWeight: 800 }}>HackPick</span>
                </div>
                <span className="admin-nav-badge">
                  {visibleRegistrations.filter((r) => matchesEventSeries(r.event_name, "hackpick")).length}
                </span>
              </button>

              {/* Menu 3: ShePitch Event Workspace (Chennai & Coimbatore Editions) */}
              <button
                type="button"
                onClick={() => setActiveTab("shepitch")}
                className={`admin-nav-item ${activeTab === "shepitch" ? "active" : ""}`}
                style={
                  activeTab === "shepitch"
                    ? { background: "linear-gradient(135deg, rgba(124,58,237,0.12), rgba(236,72,153,0.12))", color: "#9333EA", borderColor: "rgba(192,38,211,0.35)" }
                    : undefined
                }
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px", textAlign: "left" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                    <path d="M2 17l10 5 10-5"></path>
                    <path d="M2 12l10 5 10-5"></path>
                  </svg>
                  <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
                    <span style={{ fontWeight: 800 }}>ShePitch</span>
                    <span style={{ fontSize: "10.5px", fontWeight: 600, opacity: 0.78 }}>
                      Chennai &amp; Coimbatore
                    </span>
                  </div>
                </div>
                <span className="admin-nav-badge">
                  {visibleRegistrations.filter(
                    (r) =>
                      matchesEventSeries(r.event_name, "shepitch_chennai") ||
                      matchesEventSeries(r.event_name, "shepitch_coimbatore")
                  ).length}
                </span>
              </button>

              {/* Menu 4: Support Desk (Per-Event Ticketing) */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab("support-queries");
                  fetchSupportQueries();
                }}
                className={`admin-nav-item ${activeTab === "support-queries" ? "active" : ""}`}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  </svg>
                  <span>Support Desk</span>
                </div>
                <span className="admin-nav-badge">
                  {openSupportCount}
                </span>
              </button>

              {/* Menu 4B: Feedback Management */}
              <button
                type="button"
                onClick={() => setActiveTab("feedback")}
                className={`admin-nav-item ${activeTab === "feedback" ? "active" : ""}`}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="16" y1="13" x2="8" y2="13"></line>
                    <line x1="16" y1="17" x2="8" y2="17"></line>
                  </svg>
                  <span>Feedback Desk</span>
                </div>
              </button>

              {/* Menu 4C: Reviews Management */}
              <button
                type="button"
                onClick={() => setActiveTab("reviews")}
                className={`admin-nav-item ${activeTab === "reviews" ? "active" : ""}`}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                  </svg>
                  <span>Reviews Desk</span>
                </div>
              </button>

              {/* Menu 4D: Volunteer Logins */}
              <button
                type="button"
                onClick={() => setActiveTab("volunteers")}
                className={`admin-nav-item ${activeTab === "volunteers" ? "active" : ""}`}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="7" height="7"></rect>
                    <rect x="14" y="3" width="7" height="7"></rect>
                    <rect x="3" y="14" width="7" height="7"></rect>
                    <path d="M14 14h3v3h-3z"></path>
                    <path d="M18 18h3v3h-3z"></path>
                  </svg>
                  <span>Volunteer Logins</span>
                </div>
              </button>

              {/* Menu 5: Brevo Mail & Database */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab("brevo-db");
                  fetchSmtpStatus();
                }}
                className={`admin-nav-item ${activeTab === "brevo-db" ? "active" : ""}`}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <ellipse cx="12" cy="5" rx="9" ry="3"></ellipse>
                    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>
                    <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"></path>
                  </svg>
                  <span>Brevo &amp; Resend Mail</span>
                </div>
                <span className="admin-nav-badge">
                  {smtpInfo?.connected ? "Live" : "Brevo"}
                </span>
              </button>

              {/* Menu 6: Warning (Protected Deletion Zone) */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab("warning");
                  setWarningSelectedIds([]);
                }}
                className={`admin-nav-item ${activeTab === "warning" ? "active" : ""}`}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px", color: "#dc2626" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                    <line x1="12" y1="9" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                  <span>Warning</span>
                </div>
                <span className="admin-nav-badge" style={{ color: "#b91c1c", background: "#fef2f2", borderColor: "#fecaca" }}>
                  Delete
                </span>
              </button>
            </nav>

            <hr style={{ border: "none", borderTop: "1px solid #f1f5f9", margin: "10px 0" }} />

            {/* Quick Actions & Logout with identical uniform colors */}
            <div className="admin-quick-actions">
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={visibleRegistrations.length === 0}
                className="admin-nav-item"
                style={{
                  cursor: visibleRegistrations.length === 0 ? "not-allowed" : "pointer",
                  opacity: visibleRegistrations.length === 0 ? 0.5 : 1,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="7 10 12 15 17 10"></polyline>
                    <line x1="12" y1="15" x2="12" y2="3"></line>
                  </svg>
                  <span>Export Excel Sheet</span>
                </div>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="admin-nav-item"
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                  </svg>
                  <span>Log Out of Desk</span>
                </div>
              </button>
            </div>
          </aside>

          {/* ── MOBILE BOTTOM-RIGHT FLOATING ACTION BUTTON (FAB) ── */}
          <button
            type="button"
            className={`admin-mobile-fab ${mobileMenuOpen ? "open" : ""}`}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle Navigation Menus"
            title={mobileMenuOpen ? "Close Desk Menus" : "Open Desk Menus"}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>

          {/* ── MOBILE SPEED-DIAL FLOATING MENU OVERLAY (ONE-BY-ONE APPEARANCE) ── */}
          {mobileMenuOpen && (
            <>
              <div className="admin-speed-dial-backdrop" onClick={() => setMobileMenuOpen(false)}></div>
              <div className="admin-speed-dial-stack">
                {/* 1. Overview & Metrics */}
                <button
                  type="button"
                  onClick={() => { setActiveTab("overview"); setMobileMenuOpen(false); }}
                  className={`admin-speed-dial-pill ${activeTab === "overview" ? "active" : ""}`}
                  style={{ animationDelay: "0.22s" }}
                >
                  <span className="speed-dial-label">Overview &amp; Metrics</span>
                  <span className="speed-dial-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
                  </span>
                </button>

                {/* 2. HackPick Event (First - strictly HackPick menu label) */}
                <button
                  type="button"
                  onClick={() => { setActiveTab("hackpick"); setMobileMenuOpen(false); }}
                  className={`admin-speed-dial-pill ${activeTab === "hackpick" ? "active" : ""}`}
                  style={{ animationDelay: "0.19s" }}
                >
                  <span className="speed-dial-label">HackPick</span>
                  <span className="speed-dial-badge">
                    {visibleRegistrations.filter((r) => matchesEventSeries(r.event_name, "hackpick")).length}
                  </span>
                  <span className="speed-dial-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path></svg>
                  </span>
                </button>

                {/* 3. ShePitch Event */}
                <button
                  type="button"
                  onClick={() => { setActiveTab("shepitch"); setMobileMenuOpen(false); }}
                  className={`admin-speed-dial-pill ${activeTab === "shepitch" ? "active" : ""}`}
                  style={{ animationDelay: "0.16s" }}
                >
                  <span className="speed-dial-label">ShePitch</span>
                  <span className="speed-dial-badge">
                    {visibleRegistrations.filter((r) => matchesEventSeries(r.event_name, "shepitch_chennai") || matchesEventSeries(r.event_name, "shepitch_coimbatore")).length}
                  </span>
                  <span className="speed-dial-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path></svg>
                  </span>
                </button>

                {/* 4. Support Desk */}
                <button
                  type="button"
                  onClick={() => { setActiveTab("support-queries"); fetchSupportQueries(); setMobileMenuOpen(false); }}
                  className={`admin-speed-dial-pill ${activeTab === "support-queries" ? "active" : ""}`}
                  style={{ animationDelay: "0.13s" }}
                >
                  <span className="speed-dial-label">Support Desk</span>
                  <span className="speed-dial-badge">{openSupportCount}</span>
                  <span className="speed-dial-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                  </span>
                </button>

                {/* 4B. Feedback Management */}
                <button
                  type="button"
                  onClick={() => { setActiveTab("feedback"); setMobileMenuOpen(false); }}
                  className={`admin-speed-dial-pill ${activeTab === "feedback" ? "active" : ""}`}
                  style={{ animationDelay: "0.12s" }}
                >
                  <span className="speed-dial-label">Feedback Desk</span>
                  <span className="speed-dial-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                  </span>
                </button>

                {/* 4C. Reviews Management */}
                <button
                  type="button"
                  onClick={() => { setActiveTab("reviews"); setMobileMenuOpen(false); }}
                  className={`admin-speed-dial-pill ${activeTab === "reviews" ? "active" : ""}`}
                  style={{ animationDelay: "0.11s" }}
                >
                  <span className="speed-dial-label">Reviews Desk</span>
                  <span className="speed-dial-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                  </span>
                </button>

                {/* 4D. Volunteer Logins */}
                <button
                  type="button"
                  onClick={() => { setActiveTab("volunteers"); setMobileMenuOpen(false); }}
                  className={`admin-speed-dial-pill ${activeTab === "volunteers" ? "active" : ""}`}
                  style={{ animationDelay: "0.105s" }}
                >
                  <span className="speed-dial-label">Volunteer Logins</span>
                  <span className="speed-dial-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
                  </span>
                </button>

                {/* 5. Brevo Mail & Database */}
                <button
                  type="button"
                  onClick={() => { setActiveTab("brevo-db"); setMobileMenuOpen(false); fetchSmtpStatus(); }}
                  className={`admin-speed-dial-pill ${activeTab === "brevo-db" ? "active" : ""}`}
                  style={{ animationDelay: "0.10s" }}
                >
                  <span className="speed-dial-label">Brevo Mail &amp; Database</span>
                  <span className="speed-dial-badge">{smtpInfo?.connected ? "Live" : "Brevo"}</span>
                  <span className="speed-dial-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"></path></svg>
                  </span>
                </button>

                {/* 6. Warning Zone */}
                <button
                  type="button"
                  onClick={() => { setActiveTab("warning"); setWarningSelectedIds([]); setMobileMenuOpen(false); }}
                  className={`admin-speed-dial-pill ${activeTab === "warning" ? "active" : ""}`}
                  style={{ animationDelay: "0.08s" }}
                >
                  <span className="speed-dial-label" style={{ color: activeTab === "warning" ? "#ffffff" : "#dc2626" }}>Warning</span>
                  <span className="speed-dial-icon" style={{ color: activeTab === "warning" ? "#ffffff" : "#dc2626" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                  </span>
                </button>

                {/* 7. Export Excel Sheet */}
                <button
                  type="button"
                  onClick={() => { handleExportExcel(); setMobileMenuOpen(false); }}
                  disabled={visibleRegistrations.length === 0}
                  className="admin-speed-dial-pill"
                  style={{ animationDelay: "0.05s", opacity: visibleRegistrations.length === 0 ? 0.6 : 1 }}
                >
                  <span className="speed-dial-label">Export Excel Sheet</span>
                  <span className="speed-dial-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                  </span>
                </button>

                {/* 8. Log Out */}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="admin-speed-dial-pill"
                  style={{ animationDelay: "0.02s" }}
                >
                  <span className="speed-dial-label">Log Out of Desk</span>
                  <span className="speed-dial-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                  </span>
                </button>
              </div>
            </>
          )}

          {/* ── MAIN CONTENT AREA ── */}
          <main style={{ minWidth: 0 }}>
            {/* Header Title & Quick Actions */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "16px",
                marginBottom: "28px",
              }}
            >
              <div>
                <h1
                  style={{
                    fontFamily: "'Outfit', sans-serif",
                    fontSize: activeTab === "overview" ? "clamp(34px, 5vw, 48px)" : "28px",
                    fontWeight: 900,
                    color: "#0f172a",
                    margin: "4px 0",
                    letterSpacing: activeTab === "overview" ? "-0.025em" : "0",
                    lineHeight: 1.08,
                  }}
                >
                  {activeTab === "overview" && "Executive Overview & Metrics"}
                  {activeTab === "shepitch" &&
                    (shepitchEditionTab === "shepitch_chennai"
                      ? currentShePitchChennaiTitle
                      : currentShePitchCoimbatoreTitle)}
                  {activeTab === "hackpick" && currentHackPickTitle}
                  {activeTab === "support-queries" && "Support Desk & Event Ticketing"}
                  {activeTab === "feedback" && "Feedback Management Desk"}
                  {activeTab === "reviews" && "Reviews Management Console"}
                  {activeTab === "warning" && "Warning: Record Deletion Center"}
                  {activeTab === "brevo-db" && "Brevo & Resend Mail + Database Infrastructure"}
                </h1>
                <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>
                  {activeTab === "overview" && "Live registration metrics, revenue counters, and WhatsApp community links."}
                  {activeTab === "shepitch" && "Unified Chennai & Coimbatore edition management for teams, payments, colleges, emails, juries, and edition launches."}
                  {activeTab === "hackpick" && `Complete ${currentHackPickTitle} management for teams, payments, colleges, emails, juries, and edition launches.`}
                  {activeTab === "support-queries" && "Inspect event-wise participant support tickets and mark resolved queries as Solved."}
                  {activeTab === "feedback" && "View all submitted student feedback responses, call participants, update follow-up status, and export Excel reports."}
                  {activeTab === "reviews" && "Track total 1–5 star ratings, star distributions, student contact numbers, and export reviews."}
                  {activeTab === "warning" && "Selectively delete registered teams, colleges, or email transmission logs with authorization verification."}
                  {activeTab === "brevo-db" && "Brevo relay health, custom domain transmission status, and PostgreSQL sync."}
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                {/* Dedicated Overview Report Download Button */}
                {activeTab === "overview" && (
                  <button
                    type="button"
                    onClick={handleExportOverviewReport}
                    className="glacier-btn"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "10px 16px",
                      borderRadius: "8px",
                      border: "1px solid rgba(16, 185, 129, 0.3)",
                      background: "rgba(16, 185, 129, 0.08)",
                      color: "#059669",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                    title="Download Executive KPI Summary Excel Workbook"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    <span>Download Overview Report (.xlsx)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={refreshAllData}
                  className="glacier-btn"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 16px",
                    borderRadius: "12px",
                    border: "1.5px solid #e2e8f0",
                    background: "#ffffff",
                    color: "#334155",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                  }}
                  title="Refresh and sync data"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    style={{ animation: loading ? "spin 1s linear infinite" : "none" }}
                  >
                    <polyline points="23 4 23 10 17 10"></polyline>
                    <polyline points="1 20 1 14 7 14"></polyline>
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                  </svg>
                  <span>Sync Records</span>
                </button>
              </div>
            </div>

            {/* ── TAB 1: OVERVIEW & METRICS (KPIs TOP -> BIG WHATSAPP -> BIG FLAGSHIP CARDS -> TESTING LAST) ── */}
            {activeTab === "overview" && (
              <div>
                {/* 1. KPI Metrics Grid at TOP */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "18px",
                    marginBottom: "28px",
                  }}
                >
                  {/* Stat 1: Revenue */}
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1.5px solid #e2e8f0",
                      borderRadius: "20px",
                      padding: "24px 26px",
                      boxShadow: "0 4px 14px rgba(15, 23, 42, 0.03)",
                    }}
                  >
                    <div style={{ fontSize: "11.5px", color: "#64748b", textTransform: "uppercase", fontWeight: 800, letterSpacing: "0.5px" }}>
                      REVENUE COLLECTED
                    </div>
                    <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "38px", fontWeight: 900, color: "#059669", marginTop: "6px" }}>
                      ₹{totalRevenue}
                    </div>
                    <div style={{ fontSize: "12.5px", color: "#10b981", marginTop: "4px", fontWeight: 600 }}>
                      Razorpay Active
                    </div>
                  </div>

                  {/* Stat 2: HackPick */}
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1.5px solid #dbeafe",
                      borderRadius: "20px",
                      padding: "24px 26px",
                      boxShadow: "0 4px 14px rgba(37, 99, 235, 0.04)",
                    }}
                  >
                    <div style={{ fontSize: "11.5px", color: "#64748b", textTransform: "uppercase", fontWeight: 800, letterSpacing: "0.5px" }}>
                      HACKPICK SQUADS
                    </div>
                    <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "38px", fontWeight: 900, color: "#2563EB", marginTop: "6px" }}>
                      {hackpickCount}
                    </div>
                    <div style={{ fontSize: "12.5px", color: "#64748b", marginTop: "4px", fontWeight: 500 }}>
                      ₹299 flat per squad
                    </div>
                  </div>

                  {/* Stat 3: ShePitch Chennai */}
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1.5px solid #e2e8f0",
                      borderRadius: "20px",
                      padding: "24px 26px",
                      boxShadow: "0 4px 14px rgba(15, 23, 42, 0.03)",
                    }}
                  >
                    <div style={{ fontSize: "11.5px", color: "#64748b", textTransform: "uppercase", fontWeight: 800, letterSpacing: "0.5px" }}>
                      SHEPITCH CHENNAI SQUADS
                    </div>
                    <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "38px", fontWeight: 900, color: "#C026D3", marginTop: "6px" }}>
                      {shepitchChennaiCount}
                    </div>
                    <div style={{ fontSize: "12.5px", color: "#64748b", marginTop: "4px", fontWeight: 500 }}>
                      ₹99 per participant
                    </div>
                  </div>

                  {/* Stat 4: ShePitch Coimbatore */}
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1.5px solid #e2e8f0",
                      borderRadius: "20px",
                      padding: "24px 26px",
                      boxShadow: "0 4px 14px rgba(15, 23, 42, 0.03)",
                    }}
                  >
                    <div style={{ fontSize: "11.5px", color: "#64748b", textTransform: "uppercase", fontWeight: 800, letterSpacing: "0.5px" }}>
                      SHEPITCH COIMBATORE SQUADS
                    </div>
                    <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "38px", fontWeight: 900, color: "#9333EA", marginTop: "6px" }}>
                      {shepitchCoimbatoreCount}
                    </div>
                    <div style={{ fontSize: "12.5px", color: "#64748b", marginTop: "4px", fontWeight: 500 }}>
                      ₹99 per participant
                    </div>
                  </div>
                </div>

                {/* 2. Big Professional WhatsApp Community Links Panel */}
                <div
                  className="glacier-card"
                  style={{
                    background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
                    border: "1.5px solid #cbd5e1",
                    borderRadius: "24px",
                    padding: "clamp(16px, 4vw, 28px)",
                    marginBottom: "30px",
                    boxShadow: "0 10px 30px rgba(15, 23, 42, 0.04)",
                    minWidth: 0,
                    maxWidth: "100%",
                    boxSizing: "border-box",
                    overflow: "hidden",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "18px", minWidth: 0 }}>
                    <div style={{ minWidth: 0, maxWidth: "100%" }}>
                      <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(18px, 4vw, 21px)", fontWeight: 900, color: "#0f172a", overflowWrap: "anywhere" }}>
                        Current Events WhatsApp Community Links
                      </div>
                      <div style={{ fontSize: "13.5px", color: "#64748b", marginTop: "3px" }}>
                        Update WhatsApp group links for live events — changes sync immediately to the Student Portal.
                      </div>
                    </div>
                    {whatsappSavedMsg && (
                      <span style={{ fontSize: "12.5px", fontWeight: 800, color: "#059669", background: "rgba(16, 185, 129, 0.12)", padding: "6px 14px", borderRadius: "9px" }}>
                        ✓ {whatsappSavedMsg}
                      </span>
                    )}
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: "16px", minWidth: 0 }}>
                    {editions
                      .filter((ed) => ed.status === "active")
                      .map((ed) => {
                        const draftVal = whatsappDrafts[ed.slug] ?? ed.whatsappLink ?? "";
                        const isHpEd = ed.series === "hackpick";
                        return (
                          <div
                            key={ed.slug}
                            style={{
                              padding: "clamp(14px, 3.5vw, 20px)",
                              borderRadius: "16px",
                              background: "#ffffff",
                              border: isHpEd ? "1.5px solid #bfdbfe" : "1.5px solid #e9d5ff",
                              display: "flex",
                              flexDirection: "column",
                              gap: "12px",
                              minWidth: 0,
                              maxWidth: "100%",
                              boxSizing: "border-box",
                            }}
                          >
                            <div>
                              <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, color: "#0f172a" }}>
                                {isHpEd ? "HackPick" : "ShePitch"}
                              </div>
                              <div style={{ fontSize: "13px", fontWeight: 700, color: isHpEd ? "#2563EB" : "#9333EA" }}>
                                {ed.title.replace(/^(HackPick|ShePitch)\s*/i, "").trim() || ed.title}
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", minWidth: 0 }}>
                              <input
                                type="url"
                                placeholder="https://chat.whatsapp.com/..."
                                value={draftVal}
                                onChange={(e) =>
                                  setWhatsappDrafts((prev) => ({
                                    ...prev,
                                    [ed.slug]: e.target.value,
                                  }))
                                }
                                style={{
                                  flex: "1 1 180px",
                                  minWidth: 0,
                                  width: "100%",
                                  boxSizing: "border-box",
                                  height: "46px",
                                  padding: "0 14px",
                                  borderRadius: "10px",
                                  border: "1.5px solid #cbd5e1",
                                  background: "#f8fafc",
                                  fontSize: "13.5px",
                                  color: "#0f172a",
                                  outline: "none",
                                }}
                              />
                              <button
                                type="button"
                                disabled={savingWhatsappSlug === ed.slug}
                                onClick={() => handleSaveWhatsappLink(ed)}
                                className="glacier-btn"
                                style={{
                                  height: "46px",
                                  padding: "0 20px",
                                  borderRadius: "10px",
                                  border: "none",
                                  background: isHpEd ? HACKPICK_BLUE_GRADIENT : LOGO_GRADIENT,
                                  color: "#ffffff",
                                  fontSize: "13px",
                                  fontWeight: 800,
                                  cursor: savingWhatsappSlug === ed.slug ? "wait" : "pointer",
                                }}
                              >
                                {savingWhatsappSlug === ed.slug ? "Saving..." : "Update Link"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* ── EVENT BREAKDOWN CONSOLE CARDS (CLICK TO VIEW COLLEGE-WISE TEAMS & STUDENTS) ── */}
                <div style={{ marginBottom: "28px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                    <div>
                      <h3 style={{ fontSize: "17px", fontWeight: 900, color: "#0f172a", margin: "0 0 4px 0" }}>
                        Flagship Event Arenas &amp; College Consoles
                      </h3>
                      <p style={{ color: "#64748b", fontSize: "13px", margin: 0 }}>
                        Click any event box below to inspect its collected revenue, unique colleges, and college-wise team rosters.
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                      gap: "20px",
                    }}
                  >
                    {/* Box 1: HackPick (First, BIG, Title Top + Edition Below, No Top Tags) */}
                    <div
                      onClick={() => setSelectedEventConsole(selectedEventConsole === "hackpick" ? null : "hackpick")}
                      style={{
                        background: selectedEventConsole === "hackpick" ? "linear-gradient(135deg, rgba(37, 99, 235, 0.08) 0%, rgba(14, 165, 233, 0.08) 100%)" : "#ffffff",
                        border: selectedEventConsole === "hackpick" ? "2px solid #2563EB" : "1.5px solid #dbeafe",
                        borderRadius: "22px",
                        padding: "28px",
                        cursor: "pointer",
                        boxShadow: "0 6px 20px rgba(37, 99, 235, 0.06)",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                        <div>
                          <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "26px", fontWeight: 900, color: "#0f172a", margin: 0, lineHeight: 1.1 }}>
                            HackPick
                          </h4>
                          <div style={{ fontSize: "14px", fontWeight: 800, color: "#2563EB", marginTop: "3px" }}>
                            {currentHackPickTitle.replace(/^HackPick\s*/i, "").trim() || "Chennai Edition"}
                          </div>
                        </div>
                        <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, color: "#2563EB" }}>
                          ₹{hackpickRevenue}
                        </span>
                      </div>

                      <div style={{ display: "flex", gap: "24px", paddingTop: "16px", marginTop: "14px", borderTop: "1px solid #f1f5f9" }}>
                        <div>
                          <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase" }}>Registered Squads</span>
                          <div style={{ fontSize: "26px", fontWeight: 900, color: "#0f172a" }}>{hackpickCount}</div>
                        </div>
                        <div>
                          <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase" }}>Colleges</span>
                          <div style={{ fontSize: "26px", fontWeight: 900, color: "#2563EB" }}>
                            {new Set(visibleRegistrations.filter(r => r.event_name === "hackpick").map(r => r.college_name.trim().toLowerCase())).size}
                          </div>
                        </div>
                      </div>

                      <div style={{ marginTop: "16px", fontSize: "13px", fontWeight: 800, color: "#2563EB" }}>
                        {selectedEventConsole === "hackpick" ? "✓ Console Open" : "Open College-Wise Console ↗"}
                      </div>
                    </div>

                    {/* Box 2: ShePitch Chennai Edition 2 (BIG, Title Top + Edition Below, No Top Tags) */}
                    <div
                      onClick={() => setSelectedEventConsole(selectedEventConsole === "shepitch_chennai" ? null : "shepitch_chennai")}
                      style={{
                        background: selectedEventConsole === "shepitch_chennai" ? "linear-gradient(135deg, rgba(192, 38, 211, 0.08) 0%, rgba(124, 58, 237, 0.08) 100%)" : "#ffffff",
                        border: selectedEventConsole === "shepitch_chennai" ? "2px solid #C026D3" : "1.5px solid #f3e8ff",
                        borderRadius: "22px",
                        padding: "28px",
                        cursor: "pointer",
                        boxShadow: "0 6px 20px rgba(192, 38, 211, 0.06)",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                        <div>
                          <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "26px", fontWeight: 900, color: "#0f172a", margin: 0, lineHeight: 1.1 }}>
                            ShePitch
                          </h4>
                          <div style={{ fontSize: "14px", fontWeight: 800, color: "#C026D3", marginTop: "3px" }}>
                            Chennai Edition 2
                          </div>
                        </div>
                        <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, color: "#C026D3" }}>
                          ₹{shepitchChennaiRevenue}
                        </span>
                      </div>

                      <div style={{ display: "flex", gap: "24px", paddingTop: "16px", marginTop: "14px", borderTop: "1px solid #f1f5f9" }}>
                        <div>
                          <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase" }}>Registered Squads</span>
                          <div style={{ fontSize: "26px", fontWeight: 900, color: "#0f172a" }}>{shepitchChennaiCount}</div>
                        </div>
                        <div>
                          <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase" }}>Colleges</span>
                          <div style={{ fontSize: "26px", fontWeight: 900, color: "#7C3AED" }}>
                            {new Set(visibleRegistrations.filter(r => r.event_name === "shepitch_chennai" || r.event_name === "shepitch").map(r => r.college_name.trim().toLowerCase())).size}
                          </div>
                        </div>
                      </div>

                      <div style={{ marginTop: "16px", fontSize: "13px", fontWeight: 800, color: "#C026D3" }}>
                        {selectedEventConsole === "shepitch_chennai" ? "✓ Console Open" : "Open College-Wise Console ↗"}
                      </div>
                    </div>

                    {/* Box 3: ShePitch Coimbatore Edition (BIG, Title Top + Edition Below, No Top Tags) */}
                    <div
                      onClick={() => setSelectedEventConsole(selectedEventConsole === "shepitch_coimbatore" ? null : "shepitch_coimbatore")}
                      style={{
                        background: selectedEventConsole === "shepitch_coimbatore" ? "linear-gradient(135deg, rgba(168, 85, 247, 0.08) 0%, rgba(99, 102, 241, 0.08) 100%)" : "#ffffff",
                        border: selectedEventConsole === "shepitch_coimbatore" ? "2px solid #9333EA" : "1.5px solid #e9d5ff",
                        borderRadius: "22px",
                        padding: "28px",
                        cursor: "pointer",
                        boxShadow: "0 6px 20px rgba(147, 51, 234, 0.06)",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                        <div>
                          <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "26px", fontWeight: 900, color: "#0f172a", margin: 0, lineHeight: 1.1 }}>
                            ShePitch
                          </h4>
                          <div style={{ fontSize: "14px", fontWeight: 800, color: "#9333EA", marginTop: "3px" }}>
                            Coimbatore Edition
                          </div>
                        </div>
                        <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, color: "#9333EA" }}>
                          ₹{shepitchCoimbatoreRevenue}
                        </span>
                      </div>

                      <div style={{ display: "flex", gap: "24px", paddingTop: "16px", marginTop: "14px", borderTop: "1px solid #f1f5f9" }}>
                        <div>
                          <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase" }}>Registered Squads</span>
                          <div style={{ fontSize: "26px", fontWeight: 900, color: "#0f172a" }}>{shepitchCoimbatoreCount}</div>
                        </div>
                        <div>
                          <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase" }}>Colleges</span>
                          <div style={{ fontSize: "26px", fontWeight: 900, color: "#9333EA" }}>
                            {new Set(visibleRegistrations.filter(r => r.event_name === "shepitch_coimbatore").map(r => r.college_name.trim().toLowerCase())).size}
                          </div>
                        </div>
                      </div>

                      <div style={{ marginTop: "16px", fontSize: "13px", fontWeight: 800, color: "#9333EA" }}>
                        {selectedEventConsole === "shepitch_coimbatore" ? "✓ Console Open" : "Open College-Wise Console ↗"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── INTERACTIVE EVENT DRILLDOWN CONSOLE MODAL (BLURRED BACKDROP) ── */}
                {selectedEventConsole && (
                  <div
                    onClick={() => setSelectedEventConsole(null)}
                    style={{
                      position: "fixed",
                      inset: 0,
                      zIndex: 9999,
                      background: "rgba(15, 23, 42, 0.56)",
                      backdropFilter: "blur(12px)",
                      WebkitBackdropFilter: "blur(12px)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "20px",
                      overflowY: "auto",
                    }}
                  >
                    <div
                      className="modal-animate-in"
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        background: "#ffffff",
                        borderRadius: "24px",
                        border: "1.5px solid #e2e8f0",
                        padding: "28px 30px",
                        maxWidth: "1020px",
                        width: "100%",
                        maxHeight: "88vh",
                        overflowY: "auto",
                        boxShadow: "0 28px 70px rgba(15, 23, 42, 0.28)",
                        margin: "auto",
                      }}
                    >
                      {/* Console Header */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                            <span
                              style={{
                                background: "#0f172a",
                                color: "#ffffff",
                                padding: "4px 10px",
                                borderRadius: "6px",
                                fontSize: "11px",
                                fontWeight: 900,
                                textTransform: "uppercase",
                                letterSpacing: "0.4px",
                              }}
                            >
                              EVENT CONSOLE
                            </span>
                            <h3 style={{ fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
                              {selectedEventConsole === "shepitch_chennai"
                                ? "ShePitch Chennai Edition 2"
                                : selectedEventConsole === "shepitch_coimbatore"
                                ? "ShePitch Coimbatore Edition"
                                : "HackPick 2026"}
                            </h3>
                          </div>
                          <p style={{ color: "#64748b", fontSize: "13.5px", margin: "4px 0 0 0" }}>
                            Live college-wise enrolled squads, student rosters, evaluation statuses, and certificate dispatch.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedEventConsole(null)}
                          className="glacier-btn"
                          style={{
                            background: "#f8fafc",
                            border: "1.5px solid #e2e8f0",
                            padding: "8px 14px",
                            borderRadius: "10px",
                            fontSize: "13px",
                            fontWeight: 800,
                            color: "#0f172a",
                            cursor: "pointer",
                          }}
                        >
                          ✕ Close Console
                        </button>
                      </div>

                      {/* Console Quick Metrics */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                          gap: "14px",
                          padding: "16px 20px",
                          background: "#f8fafc",
                          borderRadius: "16px",
                          border: "1px solid #e2e8f0",
                          marginBottom: "24px",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 800, textTransform: "uppercase" }}>
                            Total Registered Squads
                          </div>
                          <div style={{ fontSize: "22px", fontWeight: 900, color: "#0f172a", marginTop: "2px" }}>
                            {visibleRegistrations.filter((r) =>
                              selectedEventConsole === "hackpick"
                                ? r.event_name === "hackpick"
                                : selectedEventConsole === "shepitch_coimbatore"
                                ? r.event_name === "shepitch_coimbatore"
                                : (r.event_name === "shepitch_chennai" || r.event_name === "shepitch")
                            ).length}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 800, textTransform: "uppercase" }}>
                            Revenue Collected
                          </div>
                          <div style={{ fontSize: "22px", fontWeight: 900, color: "#059669", marginTop: "2px" }}>
                            ₹{visibleRegistrations
                              .filter((r) =>
                                selectedEventConsole === "hackpick"
                                  ? r.event_name === "hackpick"
                                  : selectedEventConsole === "shepitch_coimbatore"
                                  ? r.event_name === "shepitch_coimbatore"
                                  : (r.event_name === "shepitch_chennai" || r.event_name === "shepitch")
                              )
                              .reduce((sum, r) => sum + (r.amount_paid || 0), 0)}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 800, textTransform: "uppercase" }}>
                            Unique Participating Colleges
                          </div>
                          <div style={{ fontSize: "22px", fontWeight: 900, color: "#0f172a", marginTop: "2px" }}>
                            {new Set(
                              visibleRegistrations
                                .filter((r) =>
                                  selectedEventConsole === "hackpick"
                                    ? r.event_name === "hackpick"
                                    : selectedEventConsole === "shepitch_coimbatore"
                                    ? r.event_name === "shepitch_coimbatore"
                                    : (r.event_name === "shepitch_chennai" || r.event_name === "shepitch")
                                )
                                .map((r) => (r.college_name || "").trim().toLowerCase())
                                .filter(Boolean)
                            ).size}
                          </div>
                        </div>
                      </div>

                      {/* College-Wise Breakdown */}
                      <div>
                        <h4 style={{ fontSize: "14px", fontWeight: 900, color: "#0f172a", margin: "0 0 14px 0", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                          College-Wise Squads &amp; Students Roster
                        </h4>

                        {(() => {
                          const eventTeams = visibleRegistrations.filter((r) =>
                            selectedEventConsole === "hackpick"
                              ? r.event_name === "hackpick"
                              : selectedEventConsole === "shepitch_coimbatore"
                              ? r.event_name === "shepitch_coimbatore"
                              : (r.event_name === "shepitch_chennai" || r.event_name === "shepitch")
                          );

                          if (eventTeams.length === 0) {
                            return (
                              <div style={{ padding: "32px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "14px", border: "1px solid #e2e8f0" }}>
                                No squads registered for this event yet.
                              </div>
                            );
                          }

                          // Group by college
                          const collegeMap = new Map<string, RegistrationRecord[]>();
                          eventTeams.forEach((t) => {
                            const cName = (t.college_name || "Unspecified College").trim();
                            if (!collegeMap.has(cName)) collegeMap.set(cName, []);
                            collegeMap.get(cName)!.push(t);
                          });

                          return (
                            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                              {Array.from(collegeMap.entries()).map(([cName, cTeams], cIdx) => {
                                const isExpanded = expandedCollegeKey === cName;
                                const cStudents = cTeams.reduce((sum, t) => sum + (t.team_size || 0), 0);
                                const cRevenue = cTeams.reduce((sum, t) => sum + (t.amount_paid || 0), 0);

                                return (
                                  <div
                                    key={cIdx}
                                    className="glacier-card"
                                    style={{
                                      border: isExpanded ? "1.5px solid #0f172a" : "1.5px solid #e2e8f0",
                                      borderRadius: "16px",
                                      background: "#ffffff",
                                      overflow: "visible",
                                    }}
                                  >
                                    {/* College Header */}
                                    <div
                                      onClick={() => setExpandedCollegeKey(isExpanded ? null : cName)}
                                      style={{
                                        padding: "16px 20px",
                                        background: isExpanded ? "#f1f5f9" : "#f8fafc",
                                        borderRadius: isExpanded ? "14px 14px 0 0" : "14px",
                                        display: "flex",
                                        flexWrap: "wrap",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        gap: "12px",
                                        cursor: "pointer",
                                      }}
                                    >
                                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                        <div
                                          style={{
                                            width: "36px",
                                            height: "36px",
                                            borderRadius: "10px",
                                            background: "#0f172a",
                                            color: "#ffffff",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                          }}
                                        >
                                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                            <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"></path>
                                            <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"></path>
                                            <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"></path>
                                          </svg>
                                        </div>
                                        <div>
                                          <h5 style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                                            {cName}
                                          </h5>
                                          <span style={{ fontSize: "12px", color: "#64748b" }}>
                                            {cTeams.length} Squads • {cStudents} Students Enrolled • ₹{cRevenue} Collected
                                          </span>
                                        </div>
                                      </div>

                                      <span
                                        style={{
                                          fontSize: "12px",
                                          fontWeight: 800,
                                          color: "#0f172a",
                                          padding: "6px 12px",
                                          borderRadius: "8px",
                                          border: "1px solid #cbd5e1",
                                          background: "#ffffff",
                                        }}
                                      >
                                        {isExpanded ? "▲ Hide Squads & Students" : "▼ Expand Squads & Students"}
                                      </span>
                                    </div>

                                    {/* Expanded Squads and Students List */}
                                    {isExpanded && (
                                      <div style={{ padding: "18px 20px", borderTop: "1px solid #e2e8f0" }}>
                                        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                                          {cTeams.map((team, tIdx) => (
                                            <div
                                              key={team.id || tIdx}
                                              style={{
                                                padding: "16px",
                                                borderRadius: "14px",
                                                background: "#f8fafc",
                                                border: "1px solid #e2e8f0",
                                              }}
                                            >
                                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "12px" }}>
                                                <div>
                                                  <strong style={{ fontSize: "15px", color: "#0f172a" }}>
                                                    {team.team_name}
                                                  </strong>
                                                  <span style={{ fontSize: "12px", color: "#64748b", marginLeft: "8px" }}>
                                                    ({team.domain} {team.track ? `• ${team.track}` : ""})
                                                  </span>
                                                </div>
                                                <span style={{ fontSize: "11px", fontWeight: 800, background: "#e2e8f0", color: "#0f172a", padding: "4px 10px", borderRadius: "6px" }}>
                                                  {team.round_status || "Round 1"}
                                                </span>
                                              </div>

                                              {/* Students Roster in this Squad */}
                                              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px" }}>
                                                {/* Leader */}
                                                <div style={{ background: "#ffffff", padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                                                  <div style={{ fontSize: "11px", fontWeight: 800, color: "#0f172a", textTransform: "uppercase" }}>Leader</div>
                                                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{team.leader_name}</div>
                                                  <div style={{ fontSize: "11.5px", color: "#64748b" }}>{team.leader_email}</div>
                                                  <div style={{ fontSize: "11px", color: "#94a3b8" }}>Ph: {team.mobile}</div>
                                                </div>

                                                {/* Members */}
                                                {team.members && team.members.map((m, mIdx) => (
                                                  <div key={mIdx} style={{ background: "#ffffff", padding: "10px 12px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                                                    <div style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>Member {mIdx + 2}</div>
                                                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{m.name}</div>
                                                    <div style={{ fontSize: "11.5px", color: "#64748b" }}>{m.email}</div>
                                                  </div>
                                                ))}
                                              </div>

                                              {/* Evaluation Inputs & Animated Controls */}
                                              <div style={{ marginTop: "14px", paddingTop: "14px", borderTop: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "12px" }}>
                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                                                  <div>
                                                    <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", marginBottom: "5px" }}>
                                                      Round Evaluation Status
                                                    </label>
                                                    <CustomSelect
                                                      compact
                                                      options={ROUND_STATUS_OPTIONS}
                                                      value={team.round_status || "Round 1 (PPT & Video Submission)"}
                                                      onChange={(val) => handleUpdateTeamStatus(team.id, { round_status: val })}
                                                      disabled={updatingTeamId === team.id}
                                                      placeholder="Choose evaluation stage..."
                                                    />
                                                  </div>

                                                  <div>
                                                    <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", marginBottom: "5px" }}>
                                                      Jury Feedback (Live in Portals)
                                                    </label>
                                                    <input
                                                      type="text"
                                                      placeholder="Add jury evaluation feedback..."
                                                      defaultValue={team.jury_feedback || ""}
                                                      onBlur={(e) => {
                                                        const val = e.target.value.trim();
                                                        if (val !== (team.jury_feedback || "")) {
                                                          handleUpdateTeamStatus(team.id, { jury_feedback: val });
                                                        }
                                                      }}
                                                      style={{
                                                        width: "100%",
                                                        height: "40px",
                                                        padding: "0 12px",
                                                        borderRadius: "10px",
                                                        border: "1.5px solid #cbd5e1",
                                                        background: "#ffffff",
                                                        fontSize: "12.5px",
                                                        color: "#0f172a",
                                                        outline: "none",
                                                      }}
                                                    />
                                                  </div>

                                                  <div>
                                                    <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", marginBottom: "5px" }}>
                                                      Internship Selection Purpose / Reason
                                                    </label>
                                                    <input
                                                      type="text"
                                                      placeholder="Explain why internship was selected or not selected..."
                                                      defaultValue={team.internship_reason || ""}
                                                      onBlur={(e) => {
                                                        const val = e.target.value.trim();
                                                        if (val !== (team.internship_reason || "")) {
                                                          handleUpdateTeamStatus(team.id, { internship_reason: val });
                                                        }
                                                      }}
                                                      style={{
                                                        width: "100%",
                                                        height: "40px",
                                                        padding: "0 12px",
                                                        borderRadius: "10px",
                                                        border: "1.5px solid #cbd5e1",
                                                        background: "#ffffff",
                                                        fontSize: "12.5px",
                                                        color: "#0f172a",
                                                        outline: "none",
                                                      }}
                                                    />
                                                  </div>
                                                </div>

                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "10px" }}>
                                                  <AnimatedCheckbox
                                                    checked={!!team.internship_selected}
                                                    disabled={updatingTeamId === team.id}
                                                    onChange={() => {
                                                      void handleUpdateTeamStatus(team.id, { internship_selected: !team.internship_selected });
                                                    }}
                                                    label="Internship Selected"
                                                    subLabel="Shortlisted for Ugham Venture Internship"
                                                  />

                                                  <AnimatedCheckbox
                                                    checked={!!team.certificate_issued || !!team.is_past_event}
                                                    disabled={updatingTeamId === team.id}
                                                    onChange={() => {
                                                      const nextChecked = !(!!team.certificate_issued || !!team.is_past_event);
                                                      void handleUpdateTeamStatus(team.id, {
                                                        certificate_issued: nextChecked,
                                                        is_past_event: nextChecked,
                                                        certificate_title:
                                                          team.certificate_title ||
                                                          `${formatEventName(team.event_name)} — Official Certificate`,
                                                        certificate_issued_at: nextChecked ? new Date().toISOString() : "",
                                                      });
                                                    }}
                                                    label="Issue Certificate & Move to Past Events"
                                                    subLabel="Unlocks certificate in Student Portal"
                                                  />
                                                </div>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                )}

                {/* Overview Quick Stats & Navigation Cards (HackPick First, ShePitch Second) */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                    gap: "20px",
                    marginBottom: "28px",
                  }}
                >
                  {/* Card 1: HackPick Console (First - No Teams Tag) */}
                  <div
                    style={{
                      background: "#ffffff",
                      borderRadius: "22px",
                      border: "1.5px solid #dbeafe",
                      padding: "28px",
                      boxShadow: "0 4px 18px rgba(37, 99, 235, 0.05)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <h3 style={{ fontFamily: "'Outfit', sans-serif", margin: 0, fontSize: "24px", fontWeight: 900, color: "#0f172a" }}>
                        HackPick
                      </h3>
                      <span style={{ fontSize: "13.5px", fontWeight: 700, color: "#2563EB" }}>
                        {currentHackPickTitle.replace(/^HackPick\s*/i, "").trim() || "Chennai Edition"}
                      </span>
                    </div>
                    <p style={{ fontSize: "13.5px", color: "#64748b", margin: 0, lineHeight: "1.55" }}>
                      Manage HackPick registrations, payments, refunds, colleges, documents, certificates, problem statements, and edition lifecycle.
                    </p>
                    <SequentialEventTimer phases={HACKPICK_PHASES} size="sm" accentColor="#2563EB" />
                    <button
                      type="button"
                      onClick={() => setActiveTab("hackpick")}
                      style={{
                        alignSelf: "flex-start",
                        padding: "11px 20px",
                        borderRadius: "10px",
                        fontSize: "13.5px",
                        fontWeight: 700,
                        border: "none",
                        background: HACKPICK_BLUE_GRADIENT,
                        color: "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      Open HackPick Console &rarr;
                    </button>
                  </div>

                  {/* Card 2: ShePitch Event Console (No Teams Tag) */}
                  <div
                    style={{
                      background: "#ffffff",
                      borderRadius: "22px",
                      border: "1.5px solid #f3e8ff",
                      padding: "28px",
                      boxShadow: "0 4px 18px rgba(124, 58, 237, 0.05)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <h3 style={{ fontFamily: "'Outfit', sans-serif", margin: 0, fontSize: "24px", fontWeight: 900, color: "#0f172a" }}>
                        ShePitch
                      </h3>
                      <span style={{ fontSize: "13.5px", fontWeight: 700, color: "#9333EA" }}>
                        Chennai &amp; Coimbatore Editions
                      </span>
                    </div>
                    <p style={{ fontSize: "13.5px", color: "#64748b", margin: 0, lineHeight: "1.55" }}>
                      Manage Chennai &amp; Coimbatore editions: registrations, payments, refunds, documents, certificates, juries, and launches.
                    </p>
                    <SequentialEventTimer phases={SHEPITCH_PHASES} size="sm" accentColor="#9333EA" />
                    <button
                      type="button"
                      onClick={() => setActiveTab("shepitch")}
                      className="btn-primary"
                      style={{ alignSelf: "flex-start", padding: "11px 20px", borderRadius: "10px", fontSize: "13.5px", background: LOGO_GRADIENT }}
                    >
                      Open ShePitch Console &rarr;
                    </button>
                  </div>
                </div>

                {/* Testing Data Sandbox Toggle Strip — VERY LAST on Overview */}
                <div
                  style={{
                    background: "#ffffff",
                    border: "1.5px solid #e2e8f0",
                    borderRadius: "16px",
                    padding: "16px 22px",
                    marginTop: "6px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                    boxShadow: "0 2px 8px rgba(15, 23, 42, 0.02)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <span
                      style={{
                        width: "10px",
                        height: "10px",
                        borderRadius: "50%",
                        background: showTestingData ? "#0f172a" : "#94a3b8",
                        display: "inline-block",
                      }}
                    />
                    <div>
                      <div style={{ fontSize: "13.5px", fontWeight: 800, color: "#0f172a" }}>
                        Testing Sandbox Records ({testingCount} Test Squads)
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>
                        {showTestingData
                          ? "Showing live + testing data across Registrations, Payments, Overview & Colleges. Real-time Emails Sent always excludes testing records."
                          : "Testing records hidden — showing strictly real student registrations & live revenue."}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowTestingData((prev) => !prev);
                      setRegistrationsPage(1);
                      setPaymentsPage(1);
                      setCollegesPage(1);
                    }}
                    className="glacier-btn"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "8px 14px",
                      borderRadius: "10px",
                      border: showTestingData ? "1.5px solid #0f172a" : "1.5px solid #cbd5e1",
                      background: showTestingData ? "#0f172a" : "#f8fafc",
                      color: showTestingData ? "#ffffff" : "#475569",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    <span>{showTestingData ? "Testing Data: ON" : "Testing Data: OFF"}</span>
                    <span
                      style={{
                        width: "34px",
                        height: "18px",
                        borderRadius: "99px",
                        background: showTestingData ? "rgba(255,255,255,0.22)" : "#cbd5e1",
                        position: "relative",
                        display: "inline-block",
                        transition: "background 0.2s ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: "2px",
                          left: showTestingData ? "18px" : "2px",
                          width: "14px",
                          height: "14px",
                          borderRadius: "50%",
                          background: "#ffffff",
                          transition: "left 0.2s cubic-bezier(0.22, 1, 0.36, 1)",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                        }}
                      />
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* ── SHARED EVENT EDITION CREATE / MODIFY STUDIO ── */}
            {(activeTab === "shepitch" || activeTab === "hackpick") && editionMsg && (
              <div style={{ padding: "12px 18px", borderRadius: "12px", background: "#f0fdf4", border: "1px solid #86efac", color: "#15803d", fontSize: "13.5px", fontWeight: 700, marginBottom: "18px" }}>
                ✓ {editionMsg}
              </div>
            )}
            {(activeTab === "shepitch" || activeTab === "hackpick") && emailSendSuccessMsg && (
              <div style={{ padding: "12px 18px", borderRadius: "12px", background: "#f0fdf4", border: "1px solid #86efac", color: "#15803d", fontSize: "13.5px", fontWeight: 700, marginBottom: "18px" }}>
                ✓ {emailSendSuccessMsg}
              </div>
            )}
            {(activeTab === "shepitch" || activeTab === "hackpick") && showCreateEditionForm && (() => {
                    const STUDIO_STEPS: Array<{
                      id: "identity" | "content" | "rounds" | "criteria_prizes" | "partners_gallery" | "registration";
                      num: string;
                      label: string;
                    }> = [
                      { id: "identity", num: "01", label: "Identity & Schedule" },
                      { id: "content", num: "02", label: "About & How It Works" },
                      { id: "rounds", num: "03", label: "Rounds & Timeline" },
                      { id: "criteria_prizes", num: "04", label: "Criteria & Prizes" },
                      { id: "partners_gallery", num: "05", label: "Partners & Archive" },
                      { id: "registration", num: "06", label: "Registration & Fields" },
                    ];
                    const curStepIdx = STUDIO_STEPS.findIndex((s) => s.id === studioSection);
                    const prevStep = curStepIdx > 0 ? STUDIO_STEPS[curStepIdx - 1] : null;
                    const nextStep = curStepIdx < STUDIO_STEPS.length - 1 ? STUDIO_STEPS[curStepIdx + 1] : null;
                    const isHackPickModal = newEdSeries === "hackpick";
                    const modalAccentHex = isHackPickModal ? "#2563EB" : "#9333EA";
                    const modalAccentGrad = isHackPickModal ? HACKPICK_BLUE_GRADIENT : LOGO_GRADIENT;

                    return (
                      <div
                        style={{
                          position: "fixed",
                          inset: 0,
                          background: "rgba(15, 23, 42, 0.62)",
                          backdropFilter: "blur(10px)",
                          WebkitBackdropFilter: "blur(10px)",
                          zIndex: 9999,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          padding: "20px",
                          overflowY: "auto",
                        }}
                        onClick={(e) => {
                          if (e.target === e.currentTarget) {
                            setShowCreateEditionForm(false);
                            setEditingSlug(null);
                          }
                        }}
                      >
                        <form
                          onSubmit={handleCreateNextEdition}
                          className="admin-studio-shell modal-animate-in"
                          style={{
                            width: "100%",
                            maxWidth: "1040px",
                            maxHeight: "90vh",
                            overflowY: "auto",
                            margin: "auto",
                            border: `1.5px solid ${isHackPickModal ? "rgba(37, 99, 235, 0.35)" : "rgba(192, 38, 211, 0.35)"}`,
                            boxShadow: isHackPickModal
                              ? "0 28px 70px rgba(37, 99, 235, 0.25)"
                              : "0 28px 70px rgba(124, 58, 237, 0.25)",
                          }}
                        >
                          {/* Top Studio Banner in Event Color */}
                          <div
                            className="admin-studio-header"
                            style={{
                              background: isHackPickModal
                                ? "linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #2563EB 100%)"
                                : "linear-gradient(135deg, #1e1b4b 0%, #6b21a8 60%, #EC4899 100%)",
                            }}
                          >
                            <div>
                              <span
                                style={{
                                  display: "inline-block",
                                  fontSize: "10.5px",
                                  fontWeight: 800,
                                  letterSpacing: "0.08em",
                                  textTransform: "uppercase",
                                  padding: "4px 10px",
                                  borderRadius: "999px",
                                  background: "rgba(255, 255, 255, 0.18)",
                                  color: "#ffffff",
                                  marginBottom: "6px",
                                }}
                              >
                                {editingSlug ? `MODIFYING EXISTING EVENT • ${editingSlug}` : "CREATE NEXT EVENT EDITION"}
                              </span>
                              <h3 className="admin-studio-title">
                                {editingSlug ? `Edit Details: ${newEdTitle || editingSlug}` : "Launch New Event Edition Studio"}
                              </h3>
                              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "rgba(255,255,255,0.82)" }}>
                                Configure every showcase block, competition round, partner card, and registration field section by section.
                              </p>
                            </div>
                            <button
                              type="button"
                              className="admin-studio-btn sm"
                              onClick={() => {
                                setShowCreateEditionForm(false);
                                setEditingSlug(null);
                              }}
                              style={{ background: "rgba(255,255,255,0.16)", borderColor: "rgba(255,255,255,0.3)", color: "#ffffff" }}
                            >
                              ✕ Close Studio
                            </button>
                          </div>

                          {/* Section Tabs (Desktop & Mobile) */}
                          <div className="admin-studio-nav hide-scrollbar" role="tablist" aria-label="Event Studio Sections">
                            {STUDIO_STEPS.map((st) => {
                              const isAct = studioSection === st.id;
                              return (
                                <button
                                  key={st.id}
                                  type="button"
                                  role="tab"
                                  aria-selected={isAct}
                                  className={`admin-studio-tab ${isAct ? "active" : ""}`}
                                  style={
                                    isAct
                                      ? { background: modalAccentGrad, borderColor: "transparent", color: "#ffffff" }
                                      : undefined
                                  }
                                  onClick={() => setStudioSection(st.id)}
                                >
                                  <span className="admin-studio-tab-num">{st.num}</span>
                                  <span>{st.label}</span>
                                </button>
                              );
                            })}
                        </div>

                        {/* Active Section Workspace */}
                        <div className="admin-studio-body">
                          {/* ── SECTION 01: IDENTITY, SCHEDULE & BANNER IMAGE ── */}
                          {studioSection === "identity" && (
                            <div className="admin-studio-panel ed-tab-fade">
                              <div className="admin-studio-section-head">
                                <div>
                                  <h4 className="admin-studio-section-title">01. Core Identity, Dates &amp; Hero Visual</h4>
                                  <p className="admin-studio-section-sub">Basic event identity, calendar dates, and banner showcase image.</p>
                                </div>
                              </div>

                              <div className="admin-studio-grid-3">
                                <div>
                                  <label className="admin-studio-label">Competition Series Template *</label>
                                  <CustomSelect
                                    compact
                                    value={newEdSeries}
                                    options={[
                                      { value: "shepitch_chennai", label: "ShePitch Chennai Series" },
                                      { value: "hackpick", label: "HackPick Series" },
                                      { value: "shepitch_coimbatore", label: "ShePitch Coimbatore Series" },
                                    ]}
                                    onChange={(val) => {
                                      if (!editingSlug) applyEditionSeriesDefaults(val as any);
                                      else setNewEdSeries(val as any);
                                    }}
                                  />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Edition Number *</label>
                                  <input
                                    type="number"
                                    min={1}
                                    required
                                    className="admin-studio-input"
                                    value={newEdNumber}
                                    onChange={(e) => setNewEdNumber(Number(e.target.value))}
                                  />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Publication Status *</label>
                                  <CustomSelect
                                    compact
                                    value={newEdStatus}
                                    options={[
                                      { value: "draft", label: "Draft (Hidden in Admin Until Launch)" },
                                      { value: "active", label: "Active (Live on Events Hub)" },
                                      { value: "upcoming", label: "Upcoming (Preview)" },
                                      { value: "past", label: "Past (Archived)" },
                                    ]}
                                    onChange={(val) => setNewEdStatus(val as any)}
                                  />
                                </div>
                              </div>

                              <div className="admin-studio-grid-3">
                                <div>
                                  <label className="admin-studio-label">Title of Event *</label>
                                  <input
                                    type="text"
                                    required
                                    className="admin-studio-input"
                                    value={newEdTitle}
                                    onChange={(e) => setNewEdTitle(e.target.value)}
                                    placeholder="e.g. ShePitch Chennai Edition 3"
                                  />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Badge Label</label>
                                  <input
                                    type="text"
                                    className="admin-studio-input"
                                    value={newEdBadge}
                                    onChange={(e) => setNewEdBadge(e.target.value)}
                                    placeholder="e.g. CHENNAI EDITION 3"
                                  />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Tagline / Slogan</label>
                                  <input
                                    type="text"
                                    className="admin-studio-input"
                                    value={newEdTagline}
                                    onChange={(e) => setNewEdTagline(e.target.value)}
                                    placeholder="e.g. IDEATE. DESIGN. BUILD."
                                  />
                                </div>
                              </div>

                              <div className="admin-studio-grid-3">
                                <div>
                                  <label className="admin-studio-label">Date in Calendar</label>
                                  <input
                                    type="text"
                                    className="admin-studio-input"
                                    placeholder="e.g. May 10 – Jun 05, 2027"
                                    value={newEdCalendarDate}
                                    onChange={(e) => setNewEdCalendarDate(e.target.value)}
                                  />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Grand Finale Venue (Place)</label>
                                  <input
                                    type="text"
                                    className="admin-studio-input"
                                    placeholder="e.g. IIT Madras Research Park, Chennai"
                                    value={newEdVenue}
                                    onChange={(e) => setNewEdVenue(e.target.value)}
                                  />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Registrations Window</label>
                                  <input
                                    type="text"
                                    className="admin-studio-input"
                                    placeholder="e.g. Open till May 05"
                                    value={newEdRegWindow}
                                    onChange={(e) => setNewEdRegWindow(e.target.value)}
                                  />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Schedule Note</label>
                                  <input
                                    type="text"
                                    className="admin-studio-input"
                                    value={newEdSchedule}
                                    onChange={(e) => setNewEdSchedule(e.target.value)}
                                  />
                                </div>
                              </div>

                              <div className="admin-studio-grid-2">
                                <div style={{ background: "#ffffff", padding: "16px", borderRadius: "14px", border: "1.5px solid #e2e8f0" }}>
                                  <label className="admin-studio-label">Image of Event (URL, Upload or Preset)</label>
                                  <div style={{ display: "flex", gap: "8px", marginBottom: "10px", flexWrap: "wrap" }}>
                                    <input
                                      type="text"
                                      className="admin-studio-input"
                                      style={{ flex: 1, minWidth: "160px" }}
                                      value={newEdBannerImage}
                                      onChange={(e) => setNewEdBannerImage(e.target.value)}
                                      placeholder="/assets/img/event-1.jpg or https://..."
                                    />
                                    <label className="admin-studio-btn" style={{ background: "#0f172a", borderColor: "#0f172a", color: "#ffffff", margin: 0 }}>
                                      Upload File
                                      <input
                                        type="file"
                                        accept="image/*"
                                        style={{ display: "none" }}
                                        onChange={(ev) => {
                                          const file = ev.target.files?.[0];
                                          if (!file) return;
                                          const reader = new FileReader();
                                          reader.onload = () => {
                                            if (typeof reader.result === "string") setNewEdBannerImage(reader.result);
                                          };
                                          reader.readAsDataURL(file);
                                        }}
                                      />
                                    </label>
                                  </div>
                                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                    {[
                                      { label: "ShePitch Banner", url: "/assets/img/shepitch-banner-dummy.svg" },
                                      { label: "HackPick Banner", url: "/assets/img/hackpick-banner-dummy.svg" },
                                      { label: "Stage Photo", url: "/assets/img/event-1.jpg" },
                                    ].map((preset) => (
                                      <button
                                        key={preset.url}
                                        type="button"
                                        className={`admin-studio-btn sm ${newEdBannerImage === preset.url ? "primary" : ""}`}
                                        onClick={() => setNewEdBannerImage(preset.url)}
                                      >
                                        {preset.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div style={{ background: "#ffffff", padding: "16px", borderRadius: "14px", border: "1.5px solid #e2e8f0" }}>
                                  <label className="admin-studio-label">2–4 Line Showcase Content (Main Site Summary) *</label>
                                  <textarea
                                    rows={4}
                                    required
                                    className="admin-studio-textarea"
                                    value={newEdDesc}
                                    onChange={(e) => setNewEdDesc(e.target.value)}
                                    placeholder="Write 2 to 4 crisp lines summarizing the competition for the showcase card..."
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {/* ── SECTION 02: ABOUT, QUICK HIGHLIGHTS & HOW EVENT WORKS ── */}
                          {studioSection === "content" && (
                            <div className="admin-studio-panel ed-tab-fade">
                              <div className="admin-studio-section-head">
                                <div>
                                  <h4 className="admin-studio-section-title">02. About, Quick Highlights &amp; Process Steps</h4>
                                  <p className="admin-studio-section-sub">Populates About &amp; Highlights and How It Works inside More Details.</p>
                                </div>
                              </div>

                              <div className="admin-studio-grid-2">
                                <div>
                                  <label className="admin-studio-label">Quick Highlights (One per line)</label>
                                  <textarea
                                    rows={5}
                                    className="admin-studio-textarea"
                                    value={newEdHighlights}
                                    onChange={(e) => setNewEdHighlights(e.target.value)}
                                  />
                                </div>
                                <div>
                                  <label className="admin-studio-label">About {newEdTitle || "Event"}</label>
                                  <textarea
                                    rows={5}
                                    className="admin-studio-textarea"
                                    value={newEdAbout}
                                    onChange={(e) => setNewEdAbout(e.target.value)}
                                  />
                                </div>
                              </div>

                              <div style={{ borderTop: "1.5px solid #e2e8f0", paddingTop: "18px" }}>
                                <div className="admin-studio-section-head" style={{ marginBottom: "14px" }}>
                                  <div>
                                    <h5 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "15px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                                      How Event Works ({newEdHowItWorks.length} Steps)
                                    </h5>
                                  </div>
                                  <button
                                    type="button"
                                    className="admin-studio-btn sm primary"
                                    onClick={() => setNewEdHowItWorks([...newEdHowItWorks, { step: `0${newEdHowItWorks.length + 1}`, title: "", desc: "" }])}
                                  >
                                    + Add Step
                                  </button>
                                </div>
                                <div className="admin-studio-grid-2">
                                  {newEdHowItWorks.map((st, idx) => (
                                    <div key={idx} style={{ background: "#ffffff", padding: "16px", borderRadius: "14px", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "10px" }}>
                                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "12px", fontWeight: 900, color: "#7C3AED" }}>
                                          STEP 0{idx + 1}
                                        </span>
                                        {newEdHowItWorks.length > 1 && (
                                          <button
                                            type="button"
                                            className="admin-studio-btn sm danger"
                                            onClick={() => setNewEdHowItWorks(newEdHowItWorks.filter((_, i) => i !== idx))}
                                          >
                                            Remove
                                          </button>
                                        )}
                                      </div>
                                      <input
                                        type="text"
                                        className="admin-studio-input"
                                        placeholder="Step title (e.g. Register Your Squad)"
                                        value={st.title}
                                        onChange={(e) => {
                                          const next = [...newEdHowItWorks];
                                          next[idx] = { ...next[idx], title: e.target.value };
                                          setNewEdHowItWorks(next);
                                        }}
                                      />
                                      <input
                                        type="text"
                                        className="admin-studio-input"
                                        placeholder="Brief step description"
                                        value={st.desc}
                                        onChange={(e) => {
                                          const next = [...newEdHowItWorks];
                                          next[idx] = { ...next[idx], desc: e.target.value };
                                          setNewEdHowItWorks(next);
                                        }}
                                      />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* ── SECTION 03: ROUNDS & TIMELINE ── */}
                          {studioSection === "rounds" && (
                            <div className="admin-studio-panel ed-tab-fade">
                              <div className="admin-studio-section-head">
                                <div>
                                  <h4 className="admin-studio-section-title">03. Competition Rounds &amp; Event Timeline</h4>
                                  <p className="admin-studio-section-sub">Set optional short dates (e.g. May 10) or leave blank to display round numbers 01, 02, 03.</p>
                                </div>
                                <button
                                  type="button"
                                  className="admin-studio-btn sm primary"
                                  onClick={() =>
                                    setNewEdRounds([
                                      ...newEdRounds,
                                      { roundNumber: newEdRounds.length + 1, shortDate: "", title: "", description: "", certificateNote: "Participation Certificate", mode: "Online", selection: "Advance to Next Stage" },
                                    ])
                                  }
                                >
                                  + Add Round
                                </button>
                              </div>

                              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                {newEdRounds.map((rd, rIdx) => (
                                  <div key={rIdx} style={{ background: "#ffffff", padding: "18px", borderRadius: "14px", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "12px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                      <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "13px", fontWeight: 900, color: "#2563EB" }}>
                                        ROUND 0{rIdx + 1}
                                      </span>
                                      {newEdRounds.length > 1 && (
                                        <button type="button" className="admin-studio-btn sm danger" onClick={() => setNewEdRounds(newEdRounds.filter((_, i) => i !== rIdx))}>
                                          Remove Round
                                        </button>
                                      )}
                                    </div>
                                    <div className="admin-studio-grid-2">
                                      <div>
                                        <label className="admin-studio-label">Short Date Badge (Optional)</label>
                                        <input
                                          type="text"
                                          className="admin-studio-input"
                                          placeholder="e.g. May 10 (or empty for 01)"
                                          value={rd.shortDate || ""}
                                          onChange={(e) => {
                                            const next = [...newEdRounds];
                                            next[rIdx] = { ...next[rIdx], shortDate: e.target.value };
                                            setNewEdRounds(next);
                                          }}
                                        />
                                      </div>
                                      <div>
                                        <label className="admin-studio-label">Round Title</label>
                                        <input
                                          type="text"
                                          className="admin-studio-input"
                                          placeholder="Round Title"
                                          value={rd.title}
                                          onChange={(e) => {
                                            const next = [...newEdRounds];
                                            next[rIdx] = { ...next[rIdx], title: e.target.value };
                                            setNewEdRounds(next);
                                          }}
                                        />
                                      </div>
                                    </div>
                                    <div className="admin-studio-grid-2">
                                      <div>
                                        <label className="admin-studio-label">Deliverables / Summary</label>
                                        <input
                                          type="text"
                                          className="admin-studio-input"
                                          placeholder="What teams submit"
                                          value={rd.description}
                                          onChange={(e) => {
                                            const next = [...newEdRounds];
                                            next[rIdx] = { ...next[rIdx], description: e.target.value };
                                            setNewEdRounds(next);
                                          }}
                                        />
                                      </div>
                                      <div>
                                        <label className="admin-studio-label">Certificate / Reward Note</label>
                                        <input
                                          type="text"
                                          className="admin-studio-input"
                                          placeholder="Certificate / Advancement note"
                                          value={rd.certificateNote}
                                          onChange={(e) => {
                                            const next = [...newEdRounds];
                                            next[rIdx] = { ...next[rIdx], certificateNote: e.target.value };
                                            setNewEdRounds(next);
                                          }}
                                        />
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div>
                                <label className="admin-studio-label">Event Timeline Milestones (Activity: Schedule per line)</label>
                                <textarea
                                  rows={4}
                                  className="admin-studio-textarea"
                                  value={newEdTimelineText}
                                  onChange={(e) => setNewEdTimelineText(e.target.value)}
                                />
                              </div>

                              <div style={{ borderTop: "1.5px dashed #cbd5e1", paddingTop: "18px", display: "flex", flexDirection: "column", gap: "14px" }}>
                                <div>
                                  <h5 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "15px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                                    Official Resource Links, Sample PPTs, Sample Video &amp; Finale Guide
                                  </h5>
                                  <p className="admin-studio-section-sub">Students see and download these directly inside their Event Workspace &amp; Rounds Flow.</p>
                                </div>
                                <div className="admin-studio-grid-2">
                                  <div>
                                    <label className="admin-studio-label">Event Guide Book URL</label>
                                    <input type="text" className="admin-studio-input" value={newEdGuideBookUrl} onChange={(e) => setNewEdGuideBookUrl(e.target.value)} placeholder="/api/resources/doc?type=guidebook&event=hackpick" />
                                  </div>
                                  <div>
                                    <label className="admin-studio-label">Event Brochure URL</label>
                                    <input type="text" className="admin-studio-input" value={newEdBrochureUrl} onChange={(e) => setNewEdBrochureUrl(e.target.value)} placeholder="/api/resources/doc?type=brochure&event=hackpick" />
                                  </div>
                                </div>
                                <div className="admin-studio-grid-3">
                                  <div>
                                    <label className="admin-studio-label">Round 1 Sample PPT URL</label>
                                    <input type="text" className="admin-studio-input" value={newEdRound1SamplePptUrl} onChange={(e) => setNewEdRound1SamplePptUrl(e.target.value)} />
                                  </div>
                                  <div>
                                    <label className="admin-studio-label">Round 2 Sample PPT URL</label>
                                    <input type="text" className="admin-studio-input" value={newEdRound2SamplePptUrl} onChange={(e) => setNewEdRound2SamplePptUrl(e.target.value)} />
                                  </div>
                                  <div>
                                    <label className="admin-studio-label">Round 2 Sample Video URL</label>
                                    <input type="text" className="admin-studio-input" value={newEdRound2SampleVideoUrl} onChange={(e) => setNewEdRound2SampleVideoUrl(e.target.value)} />
                                  </div>
                                </div>
                                <div className="admin-studio-grid-2">
                                  <div>
                                    <label className="admin-studio-label">Grand Finale Preparation Guide URL</label>
                                    <input type="text" className="admin-studio-input" value={newEdFinaleGuideUrl} onChange={(e) => setNewEdFinaleGuideUrl(e.target.value)} />
                                  </div>
                                  <div>
                                    <label className="admin-studio-label">Grand Finale Sample PPT URL</label>
                                    <input type="text" className="admin-studio-input" value={newEdFinaleSamplePptUrl} onChange={(e) => setNewEdFinaleSamplePptUrl(e.target.value)} />
                                  </div>
                                </div>
                                <div>
                                  <label className="admin-studio-label">Round 2 Video Presentation Checklist (One item per line)</label>
                                  <textarea
                                    rows={4}
                                    className="admin-studio-textarea"
                                    value={newEdRound2VideoReqsText}
                                    onChange={(e) => setNewEdRound2VideoReqsText(e.target.value)}
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {/* ── SECTION 04: CRITERIA, ELIGIBILITY, PRIZES & WHY EVENT ── */}
                          {studioSection === "criteria_prizes" && (
                            <div className="admin-studio-panel ed-tab-fade">
                              <div className="admin-studio-section-head">
                                <div>
                                  <h4 className="admin-studio-section-title">04. Criteria, Who Can Participate, Prizes &amp; Value</h4>
                                  <p className="admin-studio-section-sub">Configure judging parameters, eligibility guidelines, cash prizes, and benefits.</p>
                                </div>
                              </div>

                              <div className="admin-studio-grid-3">
                                <div>
                                  <label className="admin-studio-label">Who Can Participate / Eligibility</label>
                                  <textarea
                                    rows={4}
                                    className="admin-studio-textarea"
                                    value={newEdEligibility}
                                    onChange={(e) => setNewEdEligibility(e.target.value)}
                                  />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Evaluation Criteria (Param: Detail/line)</label>
                                  <textarea
                                    rows={4}
                                    className="admin-studio-textarea"
                                    value={newEdEvaluationText}
                                    onChange={(e) => setNewEdEvaluationText(e.target.value)}
                                  />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Why Event (Title: Benefit/line)</label>
                                  <textarea
                                    rows={4}
                                    className="admin-studio-textarea"
                                    value={newEdWhyText}
                                    onChange={(e) => setNewEdWhyText(e.target.value)}
                                  />
                                </div>
                              </div>

                              <div style={{ borderTop: "1.5px solid #e2e8f0", paddingTop: "18px", display: "flex", flexDirection: "column", gap: "14px" }}>
                                <div className="admin-studio-section-head">
                                  <div>
                                    <label className="admin-studio-label" style={{ marginBottom: "2px" }}>Prize Pool Headline &amp; Award Tiers</label>
                                  </div>
                                  <button
                                    type="button"
                                    className="admin-studio-btn sm primary"
                                    onClick={() => setNewEdPrizesList([...newEdPrizesList, { label: "Special Mention", amount: "₹5,000", note: "Certificate & Recognition" }])}
                                  >
                                    + Add Prize Tier
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  className="admin-studio-input"
                                  value={newEdPrizeSummary}
                                  onChange={(e) => setNewEdPrizeSummary(e.target.value)}
                                  placeholder="e.g. ₹75,000 Cash Prize Pool + Internship Opportunities"
                                />
                                <div className="admin-studio-grid-3">
                                  {newEdPrizesList.map((pz, pIdx) => (
                                    <div key={pIdx} style={{ background: "#ffffff", padding: "14px", borderRadius: "14px", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "8px" }}>
                                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                                        <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "12px", fontWeight: 900, color: "#7C3AED" }}>
                                          TIER 0{pIdx + 1}
                                        </span>
                                        {newEdPrizesList.length > 1 && (
                                          <button type="button" className="admin-studio-btn sm danger" onClick={() => setNewEdPrizesList(newEdPrizesList.filter((_, i) => i !== pIdx))}>
                                            ✕
                                          </button>
                                        )}
                                      </div>
                                      <input
                                        type="text"
                                        className="admin-studio-input"
                                        placeholder="Award label (e.g. 1st Prize)"
                                        value={pz.label}
                                        onChange={(e) => {
                                          const next = [...newEdPrizesList];
                                          next[pIdx] = { ...next[pIdx], label: e.target.value };
                                          setNewEdPrizesList(next);
                                        }}
                                      />
                                      <input
                                        type="text"
                                        className="admin-studio-input"
                                        style={{ fontWeight: 800 }}
                                        placeholder="Amount (e.g. ₹25,000)"
                                        value={pz.amount}
                                        onChange={(e) => {
                                          const next = [...newEdPrizesList];
                                          next[pIdx] = { ...next[pIdx], amount: e.target.value };
                                          setNewEdPrizesList(next);
                                        }}
                                      />
                                      <input
                                        type="text"
                                        className="admin-studio-input"
                                        placeholder="Perks & certificate note"
                                        value={pz.note}
                                        onChange={(e) => {
                                          const next = [...newEdPrizesList];
                                          next[pIdx] = { ...next[pIdx], note: e.target.value };
                                          setNewEdPrizesList(next);
                                        }}
                                      />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* ── SECTION 05: PARTNERS, ORGANIZED BY, PAST GALLERY & CONTACT ── */}
                          {studioSection === "partners_gallery" && (
                            <div className="admin-studio-panel ed-tab-fade">
                              <div className="admin-studio-section-head">
                                <div>
                                  <h4 className="admin-studio-section-title">05. Partners, Past Event Highlights &amp; Contact Desk</h4>
                                  <p className="admin-studio-section-sub">Attach partner logos, organizer credits, stamped highlight photos, and contact lines.</p>
                                </div>
                                <button
                                  type="button"
                                  className="admin-studio-btn sm primary"
                                  onClick={() => setNewEdPartners([...newEdPartners, { role: "Partner", name: "", logoUrl: "/assets/img/u-logo.png" }])}
                                >
                                  + Add Partner
                                </button>
                              </div>

                              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                {newEdPartners.map((pt, idx) => (
                                  <div key={idx} style={{ background: "#ffffff", padding: "14px", borderRadius: "14px", border: "1.5px solid #e2e8f0" }}>
                                    <div className="admin-studio-grid-3" style={{ alignItems: "end" }}>
                                      <div>
                                        <label className="admin-studio-label">Partner Name</label>
                                        <input
                                          type="text"
                                          className="admin-studio-input"
                                          placeholder="Partner Name"
                                          value={pt.name}
                                          onChange={(e) => {
                                            const next = [...newEdPartners];
                                            next[idx] = { ...next[idx], name: e.target.value };
                                            setNewEdPartners(next);
                                          }}
                                        />
                                      </div>
                                      <div>
                                        <label className="admin-studio-label">Partner Role</label>
                                        <input
                                          type="text"
                                          className="admin-studio-input"
                                          placeholder="e.g. Internship Partner"
                                          value={pt.role}
                                          onChange={(e) => {
                                            const next = [...newEdPartners];
                                            next[idx] = { ...next[idx], role: e.target.value };
                                            setNewEdPartners(next);
                                          }}
                                        />
                                      </div>
                                      <div style={{ display: "flex", gap: "8px", alignItems: "end" }}>
                                        <div style={{ flex: 1 }}>
                                          <label className="admin-studio-label">Logo URL / Asset Path</label>
                                          <input
                                            type="text"
                                            className="admin-studio-input"
                                            value={pt.logoUrl}
                                            onChange={(e) => {
                                              const next = [...newEdPartners];
                                              next[idx] = { ...next[idx], logoUrl: e.target.value };
                                              setNewEdPartners(next);
                                            }}
                                          />
                                        </div>
                                        {newEdPartners.length > 1 && (
                                          <button type="button" className="admin-studio-btn danger" onClick={() => setNewEdPartners(newEdPartners.filter((_, i) => i !== idx))}>
                                            Remove
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div className="admin-studio-grid-2">
                                <div style={{ background: "#ffffff", padding: "16px", borderRadius: "14px", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "12px" }}>
                                  <h5 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "14.5px", fontWeight: 800, color: "#0f172a", margin: 0 }}>Organized By</h5>
                                  <div>
                                    <label className="admin-studio-label">Organizer Name</label>
                                    <input type="text" className="admin-studio-input" value={newEdOrgName} onChange={(e) => setNewEdOrgName(e.target.value)} />
                                  </div>
                                  <div>
                                    <label className="admin-studio-label">Organizer Statement</label>
                                    <textarea rows={2} className="admin-studio-textarea" value={newEdOrgDesc} onChange={(e) => setNewEdOrgDesc(e.target.value)} />
                                  </div>
                                </div>

                                <div style={{ background: "#ffffff", padding: "16px", borderRadius: "14px", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "12px" }}>
                                  <h5 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "14.5px", fontWeight: 800, color: "#0f172a", margin: 0 }}>Past Events Stamped Gallery</h5>
                                  <div>
                                    <label className="admin-studio-label">Archive Caption</label>
                                    <input type="text" className="admin-studio-input" value={newEdPastNote} onChange={(e) => setNewEdPastNote(e.target.value)} />
                                  </div>
                                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                    {["/assets/img/event-1.jpg", "/assets/img/event-2.jpg", "/assets/img/final_photo_1.jpg", "/assets/img/workshop-1.jpg"].map((imgUrl) => {
                                      const picked = newEdPastImages.includes(imgUrl);
                                      return (
                                        <button
                                          key={imgUrl}
                                          type="button"
                                          className={`admin-studio-btn sm ${picked ? "primary" : ""}`}
                                          onClick={() => setNewEdPastImages(picked ? newEdPastImages.filter((x) => x !== imgUrl) : [...newEdPastImages, imgUrl])}
                                        >
                                          {picked ? "✓ " : ""}{imgUrl.split("/").pop()}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>

                              <div className="admin-studio-grid-3">
                                <div>
                                  <label className="admin-studio-label">Contact Phone</label>
                                  <input type="text" className="admin-studio-input" value={newEdContactPhone} onChange={(e) => setNewEdContactPhone(e.target.value)} />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Contact Email</label>
                                  <input type="email" className="admin-studio-input" value={newEdContactEmail} onChange={(e) => setNewEdContactEmail(e.target.value)} />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Collaboration Callout Note</label>
                                  <input type="text" className="admin-studio-input" value={newEdContactNote} onChange={(e) => setNewEdContactNote(e.target.value)} />
                                </div>
                              </div>
                            </div>
                          )}

                          {/* ── SECTION 06: PRICING, TRACKS, DOMAINS & FORM BUILDER ── */}
                          {studioSection === "registration" && (
                            <div className="admin-studio-panel ed-tab-fade">
                              <div className="admin-studio-section-head">
                                <div>
                                  <h4 className="admin-studio-section-title">06. Pricing, Squad Rules, Email Note &amp; Custom Fields</h4>
                                  <p className="admin-studio-section-sub">Control team fees, domain requirements, notifications, and add/remove custom registration inputs.</p>
                                </div>
                              </div>

                              <div className="admin-studio-grid-4">
                                <div>
                                  <label className="admin-studio-label">Pricing Mode</label>
                                  <CustomSelect
                                    compact
                                    value={newEdPricingMode}
                                    options={[
                                      { value: "per_member", label: "Per Member Fee" },
                                      { value: "flat_team", label: "Flat Squad Fee" },
                                    ]}
                                    onChange={(val) => setNewEdPricingMode(val as any)}
                                  />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Fee (INR ₹)</label>
                                  <input type="number" min={0} className="admin-studio-input" value={newEdFee} onChange={(e) => setNewEdFee(Number(e.target.value))} />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Min Members</label>
                                  <input type="number" min={1} className="admin-studio-input" value={newEdMinSize} onChange={(e) => setNewEdMinSize(Number(e.target.value))} />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Max Members</label>
                                  <input type="number" min={1} className="admin-studio-input" value={newEdMaxSize} onChange={(e) => setNewEdMaxSize(Number(e.target.value))} />
                                </div>
                              </div>

                              <div className="admin-studio-grid-3">
                                <div>
                                  <label className="admin-studio-label">WhatsApp Group Link</label>
                                  <input type="url" className="admin-studio-input" value={newEdWhatsapp} onChange={(e) => setNewEdWhatsapp(e.target.value)} />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Notification of Registration (Site Alert)</label>
                                  <input type="text" className="admin-studio-input" placeholder="e.g. Early Bird seats closing soon!" value={newEdRegNotification} onChange={(e) => setNewEdRegNotification(e.target.value)} />
                                </div>
                                <div>
                                  <label className="admin-studio-label">Reg Mail Custom Note (Sent in Email)</label>
                                  <input type="text" className="admin-studio-input" placeholder="e.g. Download template from Student Portal." value={newEdRegMailNote} onChange={(e) => setNewEdRegMailNote(e.target.value)} />
                                </div>
                              </div>

                              <div className="admin-studio-grid-2">
                                <div>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "7px" }}>
                                    <label className="admin-studio-label" style={{ marginBottom: 0 }}>Category / Event Types (Comma-Separated)</label>
                                    <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 700, color: "#be185d", cursor: "pointer" }}>
                                      <input type="checkbox" checked={newEdEnableWomensCategory} onChange={(e) => setNewEdEnableWomensCategory(e.target.checked)} />
                                      Enable Regular vs Women&apos;s Only Team
                                    </label>
                                  </div>
                                  <input type="text" className="admin-studio-input" value={newEdTracksText} onChange={(e) => setNewEdTracksText(e.target.value)} placeholder="e.g. Business Pitch, Innovation Pitch" />
                                </div>
                                <div>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "7px" }}>
                                    <label className="admin-studio-label" style={{ marginBottom: 0 }}>Domains List</label>
                                    <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 700, color: "#0f172a", cursor: "pointer" }}>
                                      <input type="checkbox" checked={newEdRequireDomain} onChange={(e) => setNewEdRequireDomain(e.target.checked)} />
                                      Require Domain Selection
                                    </label>
                                  </div>
                                  <input
                                    type="text"
                                    disabled={!newEdRequireDomain}
                                    className="admin-studio-input"
                                    style={{ background: newEdRequireDomain ? "#ffffff" : "#e2e8f0" }}
                                    value={newEdDomainsText}
                                    onChange={(e) => setNewEdDomainsText(e.target.value)}
                                    placeholder="AI, SAAS, FINTECH, EDUTECH..."
                                  />
                                </div>
                              </div>

                              <div style={{ borderTop: "1.5px dashed #cbd5e1", paddingTop: "18px" }}>
                                <div className="admin-studio-section-head" style={{ marginBottom: "12px" }}>
                                  <div>
                                    <h5 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "15px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                                      Custom Registration Fields ({newEdCustomFields.length})
                                    </h5>
                                    <p className="admin-studio-section-sub">Standard Team Name, College, Squad Members &amp; Payment are included automatically.</p>
                                  </div>
                                  <button
                                    type="button"
                                    className="admin-studio-btn sm primary"
                                    onClick={() => setNewEdCustomFields([...newEdCustomFields, { id: `field_${Date.now()}`, label: "", type: "text", required: false, placeholder: "" }])}
                                  >
                                    + Add Custom Field
                                  </button>
                                </div>

                                {newEdCustomFields.length > 0 && (
                                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                    {newEdCustomFields.map((cf, cfIdx) => (
                                      <div key={cf.id} style={{ background: "#ffffff", padding: "14px", borderRadius: "14px", border: "1.5px solid #ddd6fe" }}>
                                        <div className="admin-studio-grid-4" style={{ alignItems: "end" }}>
                                          <div>
                                            <label className="admin-studio-label">Field Label</label>
                                            <input
                                              type="text"
                                              className="admin-studio-input"
                                              placeholder="e.g. GitHub / Pitch Deck Link"
                                              value={cf.label}
                                              onChange={(e) => {
                                                const next = [...newEdCustomFields];
                                                next[cfIdx] = { ...next[cfIdx], label: e.target.value };
                                                setNewEdCustomFields(next);
                                              }}
                                            />
                                          </div>
                                          <div>
                                            <label className="admin-studio-label">Input Type</label>
                                            <CustomSelect
                                              compact
                                              options={[
                                                { value: "text", label: "Text" },
                                                { value: "url", label: "URL" },
                                                { value: "tel", label: "Phone" },
                                                { value: "email", label: "Email" },
                                                { value: "select", label: "Dropdown Select" },
                                              ]}
                                              value={cf.type}
                                              onChange={(val) => {
                                                const next = [...newEdCustomFields];
                                                next[cfIdx] = { ...next[cfIdx], type: val as CustomFormFieldDef["type"] };
                                                setNewEdCustomFields(next);
                                              }}
                                            />
                                          </div>
                                          <div>
                                            <label className="admin-studio-label">{cf.type === "select" ? "Options (Comma-Separated)" : "Placeholder Text"}</label>
                                            <input
                                              type="text"
                                              className="admin-studio-input"
                                              placeholder={cf.type === "select" ? "Option A, Option B" : "Enter placeholder..."}
                                              value={cf.type === "select" ? (cf.options || []).join(", ") : cf.placeholder || ""}
                                              onChange={(e) => {
                                                const next = [...newEdCustomFields];
                                                if (cf.type === "select") {
                                                  next[cfIdx] = { ...next[cfIdx], options: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) };
                                                } else {
                                                  next[cfIdx] = { ...next[cfIdx], placeholder: e.target.value };
                                                }
                                                setNewEdCustomFields(next);
                                              }}
                                            />
                                          </div>
                                          <div style={{ display: "flex", gap: "8px", alignItems: "center", height: "44px" }}>
                                            <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 700, color: "#334155", flex: 1 }}>
                                              <input
                                                type="checkbox"
                                                checked={cf.required}
                                                onChange={(e) => {
                                                  const next = [...newEdCustomFields];
                                                  next[cfIdx] = { ...next[cfIdx], required: e.target.checked };
                                                  setNewEdCustomFields(next);
                                                }}
                                              />
                                              Required
                                            </label>
                                            <button
                                              type="button"
                                              className="admin-studio-btn sm danger"
                                              onClick={() => setNewEdCustomFields(newEdCustomFields.filter((_, i) => i !== cfIdx))}
                                            >
                                              Remove
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Studio Navigation & Save Footer */}
                        <div className="admin-studio-footer">
                          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                            {prevStep && (
                              <button type="button" className="admin-studio-btn" onClick={() => setStudioSection(prevStep.id)}>
                                ← {prevStep.num} {prevStep.label}
                              </button>
                            )}
                            {nextStep && (
                              <button type="button" className="admin-studio-btn" onClick={() => setStudioSection(nextStep.id)} style={{ borderColor: modalAccentHex, color: modalAccentHex }}>
                                Next: {nextStep.num} {nextStep.label} →
                              </button>
                            )}
                          </div>

                          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="admin-studio-btn"
                              onClick={() => {
                                setShowCreateEditionForm(false);
                                setEditingSlug(null);
                              }}
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={editionSaving}
                              className="admin-studio-btn primary"
                              style={{ background: modalAccentGrad, borderColor: "transparent", color: "#ffffff" }}
                            >
                              {editionSaving
                                ? "Saving Event..."
                                : editingSlug
                                ? "Save Updated Event Details →"
                                : "Publish Edition to Live Site →"}
                            </button>
                          </div>
                        </div>
                      </form>
                      </div>
                    );
                  })()}

            {/* ── TAB 2: SHEPITCH EVENT WORKSPACE (CHENNAI EDITION | COIMBATORE EDITION) ── */}
            {activeTab === "shepitch" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: "18px",
                    border: "1.5px solid #e2e8f0",
                    padding: "14px 18px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "12px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      ShePitch Event Editions
                    </div>
                    <div style={{ fontSize: "13px", color: "#64748b" }}>
                      Each edition manages its own registrations, payments, colleges, emails, jury logins, and lifecycle.
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => setShepitchEditionTab("shepitch_chennai")}
                      className="admin-studio-btn"
                      style={
                        shepitchEditionTab === "shepitch_chennai"
                          ? { background: LOGO_GRADIENT, borderColor: "transparent", color: "#ffffff" }
                          : undefined
                      }
                    >
                      ShePitch • {currentShePitchChennaiTitle.replace(/^ShePitch\s*/i, "").trim() || "Chennai Edition"} (
                      {visibleRegistrations.filter((r) => matchesEventSeries(r.event_name, "shepitch_chennai")).length}
                      )
                    </button>
                    <button
                      type="button"
                      onClick={() => setShepitchEditionTab("shepitch_coimbatore")}
                      className="admin-studio-btn"
                      style={
                        shepitchEditionTab === "shepitch_coimbatore"
                          ? { background: LOGO_GRADIENT, borderColor: "transparent", color: "#ffffff" }
                          : undefined
                      }
                    >
                      ShePitch • {currentShePitchCoimbatoreTitle.replace(/^ShePitch\s*/i, "").trim() || "Coimbatore Edition"} (
                      {visibleRegistrations.filter((r) => matchesEventSeries(r.event_name, "shepitch_coimbatore")).length}
                      )
                    </button>
                  </div>
                </div>

                <AdminEventWorkspace
                  scope={shepitchEditionTab}
                  title={shepitchEditionTab === "shepitch_chennai" ? currentShePitchChennaiTitle : currentShePitchCoimbatoreTitle}
                  subtitle={
                    shepitchEditionTab === "shepitch_chennai"
                      ? "Flagship national women-led pitching edition in Chennai."
                      : "Western Tamil Nadu women-led pitching edition in Coimbatore."
                  }
                  accentHex="#9333EA"
                  accentGrad={LOGO_GRADIENT}
                  registrations={visibleRegistrations}
                  editions={editions}
                  colleges={colleges}
                  collegeCredentials={collegeCredentials}
                  juries={juries}
                  updatingTeamId={updatingTeamId}
                  resendingEmail={resendingEmail}
                  onUpdateTeamStatus={handleUpdateTeamStatus}
                  onResendSingleEmail={handleResendSingleEmail}
                  onBulkResendEventEmails={handleBulkResendEventEmails}
                  onRefreshAll={refreshAllData}
                  onAddCollege={handleAddCollegeDirect}
                  onDeleteCollege={handleDeleteCollege}
                  onSaveCollegeCredential={handleSaveCollegeCredentialDirect}
                  onDeleteCollegeCredential={handleDeleteCollegeCred}
                  onEditEdition={openEditEditionStudio}
                  onLaunchNextEdition={handleLaunchNextEditionForSeries}
                  onUpdateEditionStatus={handleUpdateEditionStatus}
                  onToggleRegistrationClosed={handleToggleEditionRegistration}
                  onRefreshJuries={fetchJuries}
                  editionStudioNode={null}
                />
              </div>
            )}

            {/* ── TAB 3: HACKPICK CURRENT EDITION WORKSPACE ── */}
            {activeTab === "hackpick" && (
              <AdminEventWorkspace
                scope="hackpick"
                title={currentHackPickTitle}
                subtitle={`${currentHackPickTitle} — registrations, payments, colleges, students list, emails, juries & edition launches.`}
                accentHex="#2563EB"
                accentGrad={HACKPICK_BLUE_GRADIENT}
                registrations={visibleRegistrations}
                editions={editions}
                colleges={colleges}
                collegeCredentials={collegeCredentials}
                juries={juries}
                updatingTeamId={updatingTeamId}
                resendingEmail={resendingEmail}
                onUpdateTeamStatus={handleUpdateTeamStatus}
                onResendSingleEmail={handleResendSingleEmail}
                onBulkResendEventEmails={handleBulkResendEventEmails}
                onRefreshAll={refreshAllData}
                onAddCollege={handleAddCollegeDirect}
                onDeleteCollege={handleDeleteCollege}
                onSaveCollegeCredential={handleSaveCollegeCredentialDirect}
                onDeleteCollegeCredential={handleDeleteCollegeCred}
                onEditEdition={openEditEditionStudio}
                onLaunchNextEdition={handleLaunchNextEditionForSeries}
                onUpdateEditionStatus={handleUpdateEditionStatus}
                onToggleRegistrationClosed={handleToggleEditionRegistration}
                onRefreshJuries={fetchJuries}
                editionStudioNode={null}
              />
            )}

            {/* ── TAB 4: BREVO & RESEND MAIL + DATABASE INFRASTRUCTURE ── */}
            {activeTab === "brevo-db" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
                {/* ── SECTION 0: RESEND API (OTP & LOGIN CREDENTIALS) ── */}
                <AdminResendSection
                  brevoSentCount={
                    Array.isArray(smtpInfo?.dispatchedEmails)
                      ? smtpInfo.dispatchedEmails.filter((e: any) => e.status === "sent").length
                      : 0
                  }
                />

                {/* ── SECTION 1: BREVO SMTP RELAY & CUSTOM DOMAIN ── */}
                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: "20px",
                    border: "1.5px solid #e2e8f0",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
                    padding: "28px 32px",
                  }}
                >
                  {/* Header */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      flexWrap: "wrap",
                      gap: "16px",
                      marginBottom: "24px",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                        <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                          Brevo Transactional Email Service
                        </h3>
                        <span
                          style={{
                            background: "rgba(16, 185, 129, 0.12)",
                            color: "#059669",
                            padding: "4px 10px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: 800,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                          }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                          Domain Authenticated: ugham.com
                        </span>
                      </div>
                      <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>
                        Official transactional delivery relay for participant squad credentials and event confirmation notices.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={fetchSmtpStatus}
                      disabled={checkingSmtp}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "9px 16px",
                        borderRadius: "8px",
                        border: "1px solid #e2e8f0",
                        background: "#ffffff",
                        color: "#475569",
                        fontSize: "13px",
                        fontWeight: 700,
                        cursor: checkingSmtp ? "not-allowed" : "pointer",
                      }}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        style={{ animation: checkingSmtp ? "spin 1s linear infinite" : "none" }}
                      >
                        <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path>
                      </svg>
                      <span>{checkingSmtp ? "Syncing..." : "Refresh"}</span>
                    </button>
                  </div>

                  {/* 2 Brief Essential Cards: Connected Status & Limit Used */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                      gap: "16px",
                      marginBottom: "20px",
                    }}
                  >
                    {/* Card 1: Connected Status */}
                    <div
                      style={{
                        padding: "20px",
                        borderRadius: "14px",
                        background: smtpInfo?.connected ? "rgba(16, 185, 129, 0.05)" : "rgba(245, 158, 11, 0.05)",
                        border: smtpInfo?.connected ? "1.5px solid rgba(16, 185, 129, 0.3)" : "1.5px solid rgba(245, 158, 11, 0.3)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                        <span style={{ fontSize: "11.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                          Relay State
                        </span>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: "3px 8px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 800,
                            background: smtpInfo?.connected ? "#10b981" : "#f59e0b",
                            color: "#ffffff",
                          }}
                        >
                          {smtpInfo?.connected ? "LIVE CONNECTED" : "ACTION REQUIRED"}
                        </span>
                      </div>
                      <div style={{ fontSize: "17px", fontWeight: 900, color: "#0f172a", marginBottom: "4px" }}>
                        {smtpInfo?.connected ? "Brevo SMTP Connected & Verified" : "SMTP Pending Configuration"}
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#475569", lineHeight: "1.5" }}>
                        <div><strong>Sender:</strong> {smtpInfo?.fromAddress || "events@ugham.com"} ({smtpInfo?.fromName || "UGHAM Events"})</div>
                        <div><strong>Host:</strong> {smtpInfo?.host || "smtp-relay.brevo.com"}:587 (STARTTLS)</div>
                      </div>
                    </div>

                    {/* Card 2: Limit Used */}
                    <div
                      style={{
                        padding: "20px",
                        borderRadius: "14px",
                        background: "rgba(124, 58, 237, 0.04)",
                        border: "1.5px solid rgba(124, 58, 237, 0.2)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                        <span style={{ fontSize: "11.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                          Daily Sending Limit Used
                        </span>
                        <span
                          style={{
                            padding: "3px 8px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 800,
                            background: "rgba(124, 58, 237, 0.12)",
                            color: "#7C3AED",
                          }}
                        >
                          Brevo Free Tier
                        </span>
                      </div>
                      <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", marginBottom: "4px" }}>
                        {smtpInfo?.emailsToday ?? 0} <span style={{ fontSize: "15px", color: "#64748b", fontWeight: 600 }}>/ 300 emails today</span>
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#64748b", marginBottom: "10px" }}>
                        {Math.max(0, 300 - (smtpInfo?.emailsToday ?? 0))} emails available remaining today (resets midnight IST).
                      </div>
                      {/* Mini sleek progress bar */}
                      <div style={{ width: "100%", height: "6px", borderRadius: "3px", background: "#e2e8f0", overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${Math.min(100, ((smtpInfo?.emailsToday ?? 0) / 300) * 100)}%`,
                            height: "100%",
                            background: "var(--grad)",
                            borderRadius: "3px",
                            transition: "width 0.3s ease",
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {/* Error & Diagnostics Section: Only shows when error occurs OR when manually requested */}
                  {(smtpInfo?.analysis?.ipRestrictionDetected || (testResult && !testResult.success) || showDiagnosticsTest) && (
                    <div
                      style={{
                        background: "#f8fafc",
                        borderRadius: "14px",
                        border: "1.5px solid #e2e8f0",
                        padding: "20px",
                        marginTop: "16px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                        <h4 style={{ margin: 0, fontSize: "14.5px", fontWeight: 800, color: "#0f172a" }}>
                          Diagnostic Test Suite &amp; Error Resolution
                        </h4>
                        <button
                          type="button"
                          onClick={() => setShowDiagnosticsTest(false)}
                          style={{ background: "transparent", border: "none", color: "#64748b", cursor: "pointer", fontSize: "12px", fontWeight: 700 }}
                        >
                          Close Test Tools ✕
                        </button>
                      </div>

                      {/* Explicit Explanation when Brevo returns IP Restriction 525 5.7.1 */}
                      {smtpInfo?.analysis?.ipRestrictionDetected && (
                        <div
                          style={{
                            padding: "14px 16px",
                            borderRadius: "10px",
                            background: "#fef2f2",
                            border: "1px solid #fecaca",
                            color: "#991b1b",
                            fontSize: "13px",
                            lineHeight: "1.5",
                            marginBottom: "16px",
                          }}
                        >
                          <div style={{ fontWeight: 800, marginBottom: "4px" }}>
                            Brevo Relay Warning: 525 5.7.1 Unauthorized IP address
                          </div>
                          <div>
                            Remove Authorized IP restriction in Brevo Dashboard &rarr; SMTP &amp; API to allow local/cloud dispatch.
                          </div>
                        </div>
                      )}

                      {/* Test input and trigger */}
                      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                        <input
                          type="email"
                          placeholder="Recipient email address (e.g. your email)..."
                          value={testRecipient}
                          onChange={(e) => setTestRecipient(e.target.value)}
                          style={{
                            flex: 1,
                            minWidth: "240px",
                            height: "42px",
                            padding: "8px 14px",
                            borderRadius: "8px",
                            border: "1.5px solid #cbd5e1",
                            background: "#ffffff",
                            fontSize: "13px",
                            outline: "none",
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => handleSendTestEmail("ping")}
                          disabled={sendingTest}
                          className="btn-primary"
                          style={{ padding: "10px 18px", borderRadius: "8px", fontSize: "13px" }}
                        >
                          {sendingTest ? "Testing..." : "Send Test Email"}
                        </button>
                      </div>

                      {testResult && (
                        <div
                          style={{
                            marginTop: "12px",
                            padding: "12px 14px",
                            borderRadius: "8px",
                            background: testResult.success ? "rgba(16, 185, 129, 0.08)" : "#fef2f2",
                            border: testResult.success ? "1px solid rgba(16, 185, 129, 0.3)" : "1px solid #fecaca",
                            fontSize: "13px",
                            color: testResult.success ? "#065f46" : "#dc2626",
                            fontWeight: 600,
                          }}
                        >
                          {testResult.message || (testResult.success ? "Test email delivered successfully" : testResult.error)}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Toggle button to open test tools when in normal state */}
                  {!smtpInfo?.analysis?.ipRestrictionDetected && (!testResult || testResult.success) && !showDiagnosticsTest && (
                    <button
                      type="button"
                      onClick={() => setShowDiagnosticsTest(true)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#7C3AED",
                        fontSize: "12.5px",
                        fontWeight: 700,
                        cursor: "pointer",
                        padding: "4px 0",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                      }}
                    >
                      <span>Need to send a test verification email? Click here &rarr;</span>
                    </button>
                  )}
                </div>

                {/* ── SECTION 2: POSTGRESQL DATABASE ENGINE & RESILIENCE ── */}
                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: "24px",
                    border: "1.5px solid #e2e8f0",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
                    padding: "32px",
                  }}
                >
                  <div style={{ marginBottom: "24px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                      <span style={{ fontSize: "12px", fontWeight: 800, color: "#059669", letterSpacing: "1px", textTransform: "uppercase" }}>
                        SECTION 02 // DATABASE &amp; DATA RESILIENCE
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", justifyContent: "space-between" }}>
                      <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                        PostgreSQL Database Engine &amp; Data Storage
                      </h3>
                      <span
                        style={{
                          background: dbStatus?.connected ? "rgba(16, 185, 129, 0.12)" : "rgba(245, 158, 11, 0.12)",
                          color: dbStatus?.connected ? "#059669" : "#d97706",
                          padding: "4px 12px",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: 800,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "currentColor" }}></span>
                        {dbStatus?.connected ? "Aiven Cloud PostgreSQL (Live)" : "Safe Local Storage Active"}
                      </span>
                    </div>
                    <p style={{ color: "#64748b", fontSize: "14px", margin: "6px 0 0 0" }}>
                      All squad registrations, participant credentials, and college directory records are securely persisted with zero data loss architecture.
                    </p>
                  </div>

                  {/* Database Info Cards */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                      gap: "16px",
                      marginBottom: "24px",
                    }}
                  >
                    <div
                      style={{
                        padding: "18px 20px",
                        borderRadius: "16px",
                        background: "#f8fafc",
                        border: "1.5px solid #e2e8f0",
                      }}
                    >
                      <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", marginBottom: "6px" }}>
                        Active Storage Engine
                      </div>
                      <div style={{ fontSize: "16px", fontWeight: 900, color: "#0f172a" }}>
                        {dbStatus?.type || "PostgreSQL / Local File"}
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                        Mode: {dbStatus?.mode || "Automatic Failover"}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: "18px 20px",
                        borderRadius: "16px",
                        background: "#f8fafc",
                        border: "1.5px solid #e2e8f0",
                      }}
                    >
                      <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", marginBottom: "6px" }}>
                        Target Host Server
                      </div>
                      <div style={{ fontSize: "14px", fontWeight: 800, color: "#7C3AED", wordBreak: "break-all" }}>
                        {dbStatus?.host || "pg-ugham.aivencloud.com"}
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                        Cloud Provider: Aiven PostgreSQL
                      </div>
                    </div>

                    <div
                      style={{
                        padding: "18px 20px",
                        borderRadius: "16px",
                        background: "#f8fafc",
                        border: "1.5px solid #e2e8f0",
                      }}
                    >
                      <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", marginBottom: "6px" }}>
                        Database &amp; Latency
                      </div>
                      <div style={{ fontSize: "16px", fontWeight: 900, color: "#0f172a" }}>
                        {dbStatus?.database || "defaultdb"}
                      </div>
                      <div style={{ fontSize: "12px", color: "#059669", fontWeight: 700, marginTop: "4px" }}>
                        Latency: {dbStatus?.latencyMs ? `${dbStatus.latencyMs}ms` : "Instant Local Access"}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: "18px 20px",
                        borderRadius: "16px",
                        background: "#f8fafc",
                        border: "1.5px solid #e2e8f0",
                      }}
                    >
                      <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", marginBottom: "6px" }}>
                        Data Integrity State
                      </div>
                      <div style={{ fontSize: "16px", fontWeight: 900, color: "#059669" }}>
                        100% Preserved
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                        Registrations Saved: {totalRegistrations} Teams
                      </div>
                    </div>
                  </div>

                  {/* Informative Diagnostic Alert */}
                  {dbStatus?.error ? (
                    <div
                      style={{
                        padding: "16px 20px",
                        borderRadius: "14px",
                        background: "#fffbeb",
                        border: "1.5px solid #fde68a",
                        color: "#92400e",
                        fontSize: "13.5px",
                        lineHeight: "1.6",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 800, marginBottom: "4px" }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2.5">
                          <circle cx="12" cy="12" r="10"></circle>
                          <line x1="12" y1="8" x2="12" y2="12"></line>
                          <line x1="12" y1="16" x2="12.01" y2="16"></line>
                        </svg>
                        <span>Database Notice: {dbStatus.error}</span>
                      </div>
                      <p style={{ margin: "4px 0 0 0", color: "#78350f" }}>
                        Automatic local JSON storage is active in <code>data/registrations.json</code> to prevent any student data loss.
                        When your Aiven PostgreSQL credentials in <code>.env.local</code> are authenticated, all records seamlessly connect with cloud storage.
                      </p>
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: "14px 18px",
                        borderRadius: "12px",
                        background: "rgba(16, 185, 129, 0.08)",
                        border: "1.5px solid rgba(16, 185, 129, 0.25)",
                        color: "#065f46",
                        fontSize: "13.5px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="3">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                      <span>Aiven PostgreSQL cloud connection is operational and synchronized.</span>
                    </div>
                  )}
                </div>
              </div>
            )}



            {/* ── SUPPORT DESK (EVENT-WISE TICKETS & RESOLUTION) ── */}
            {activeTab === "support-queries" && (() => {
              const eventMenuTabs: Array<{ key: string; label: string }> = [
                { key: "all", label: "All Events" },
                { key: "shepitch_chennai", label: "ShePitch Chennai Edition" },
                { key: "shepitch_coimbatore", label: "ShePitch Coimbatore Edition" },
                { key: "hackpick", label: currentHackPickTitle },
                ...editions
                  .filter((ed) => ed.slug !== "shepitch_chennai" && ed.slug !== "shepitch_coimbatore" && ed.slug !== "hackpick")
                  .map((ed) => ({ key: ed.slug, label: ed.title })),
              ];

              const ticketMatchesEvent = (ticket: SupportQueryRecord, key: string) => {
                if (key === "all") return true;
                const slug = (ticket.eventSlug || "").trim();
                if (!slug) return false;
                if (slug === key) return true;
                if (key === "shepitch_chennai" || key === "shepitch_coimbatore" || key === "hackpick") {
                  return matchesEventSeries(slug, key);
                }
                return false;
              };

              const eventScopedTickets = supportQueries.filter((q) => ticketMatchesEvent(q, supportEventTab));
              const openTickets = eventScopedTickets.filter((q) => q.status === "open");
              const solvedTickets = eventScopedTickets.filter((q) => q.status === "solved");
              const activeTicketsList = supportSubTab === "open" ? openTickets : solvedTickets;
              const safeSupportPage = Math.min(supportPage, Math.max(1, Math.ceil(activeTicketsList.length / PAGE_SIZE)));
              const pagedTickets = activeTicketsList.slice(
                (safeSupportPage - 1) * PAGE_SIZE,
                safeSupportPage * PAGE_SIZE
              );

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  {/* Event Menu Filter Strip */}
                  <div
                    style={{
                      background: "#ffffff",
                      borderRadius: "18px",
                      border: "1.5px solid #e2e8f0",
                      padding: "14px 16px",
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "8px",
                      alignItems: "center",
                    }}
                  >
                    {eventMenuTabs.map((tab) => {
                      const count = supportQueries.filter((q) => ticketMatchesEvent(q, tab.key)).length;
                      const isSel = supportEventTab === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => {
                            setSupportEventTab(tab.key);
                            setSupportPage(1);
                          }}
                          className={`admin-studio-btn sm ${isSel ? "primary" : ""}`}
                        >
                          {tab.label} ({count})
                        </button>
                      );
                    })}
                  </div>

                  {/* Sub-tabs: Open Tickets / Solved Tickets */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setSupportSubTab("open");
                          setSupportPage(1);
                        }}
                        className="glacier-btn"
                        style={{
                          padding: "10px 18px",
                          borderRadius: "10px",
                          border: supportSubTab === "open" ? "1.5px solid #7C3AED" : "1.5px solid #e2e8f0",
                          background: supportSubTab === "open" ? LOGO_GRADIENT : "#ffffff",
                          color: supportSubTab === "open" ? "#ffffff" : "#334155",
                          fontSize: "13px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Open Tickets ({openTickets.length})
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSupportSubTab("solved");
                          setSupportPage(1);
                        }}
                        className="glacier-btn"
                        style={{
                          padding: "10px 18px",
                          borderRadius: "10px",
                          border: supportSubTab === "solved" ? "1.5px solid #7C3AED" : "1.5px solid #e2e8f0",
                          background: supportSubTab === "solved" ? LOGO_GRADIENT : "#ffffff",
                          color: supportSubTab === "solved" ? "#ffffff" : "#334155",
                          fontSize: "13px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Solved Tickets ({solvedTickets.length})
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => fetchSupportQueries()}
                      className="glacier-btn"
                      style={{
                        padding: "9px 15px",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                        background: "#ffffff",
                        color: "#334155",
                        fontSize: "12.5px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      ↻ Refresh Tickets
                    </button>
                  </div>

                  {/* Ticket List */}
                  {activeTicketsList.length === 0 ? (
                    <div
                      style={{
                        background: "#ffffff",
                        borderRadius: "20px",
                        border: "1.5px dashed #cbd5e1",
                        padding: "60px 24px",
                        textAlign: "center",
                        color: "#64748b",
                        fontSize: "14px",
                      }}
                    >
                      {supportSubTab === "open"
                        ? "No open participant support tickets for this event right now."
                        : "No solved support tickets archived for this event yet."}
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                      {pagedTickets.map((ticket) => (
                        <div
                          key={ticket.id}
                          className="glacier-card"
                          style={{
                            background: "#ffffff",
                            borderRadius: "20px",
                            border: ticket.status === "solved" ? "1.5px solid #a7f3d0" : "1.5px solid #e2e8f0",
                            padding: "22px 24px",
                            display: "flex",
                            flexDirection: "column",
                            gap: "14px",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "6px" }}>
                                <code style={{ fontSize: "11.5px", fontWeight: 800, color: "#7C3AED", background: "#f5f3ff", padding: "3px 8px", borderRadius: "6px" }}>
                                  {ticket.id}
                                </code>
                                <span style={{ fontSize: "11px", fontWeight: 800, color: "#1d4ed8", background: "#eff6ff", padding: "3px 9px", borderRadius: "6px", border: "1px solid #bfdbfe" }}>
                                  {ticket.eventName || formatEventName(ticket.eventSlug || "") || "General Event"}
                                </span>
                                <span style={{ fontSize: "11px", fontWeight: 800, color: "#475569", background: "#f1f5f9", padding: "3px 9px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                                  {ticket.category}
                                </span>
                                <span
                                  style={{
                                    fontSize: "11px",
                                    fontWeight: 800,
                                    padding: "3px 9px",
                                    borderRadius: "6px",
                                    background: ticket.status === "solved" ? "#ecfdf5" : "#fef3c7",
                                    color: ticket.status === "solved" ? "#059669" : "#b45309",
                                    border: ticket.status === "solved" ? "1px solid #a7f3d0" : "1px solid #fde68a",
                                    textTransform: "uppercase",
                                  }}
                                >
                                  {ticket.status}
                                </span>
                              </div>
                              <h3 style={{ fontSize: "18px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
                                {ticket.title}
                              </h3>
                            </div>

                            {ticket.status === "open" ? (
                              <button
                                type="button"
                                disabled={updatingTicketId === ticket.id}
                                onClick={() => handleUpdateSupportStatus(ticket.id, "solved")}
                                className="glacier-btn"
                                style={{
                                  padding: "9px 18px",
                                  borderRadius: "10px",
                                  border: "1.5px solid transparent",
                                  background: LOGO_GRADIENT,
                                  color: "#ffffff",
                                  fontSize: "12.5px",
                                  fontWeight: 800,
                                  cursor: updatingTicketId === ticket.id ? "wait" : "pointer",
                                  flexShrink: 0,
                                }}
                              >
                                {updatingTicketId === ticket.id ? "Updating..." : "Solved ✓"}
                              </button>
                            ) : (
                              <span style={{ fontSize: "12px", fontWeight: 700, color: "#059669" }}>
                                ✓ Resolved {ticket.solvedAt ? `on ${new Date(ticket.solvedAt).toLocaleDateString("en-IN")}` : ""}
                              </span>
                            )}
                          </div>

                          <div
                            style={{
                              padding: "14px 16px",
                              borderRadius: "12px",
                              background: "#f8fafc",
                              border: "1px solid #e2e8f0",
                              fontSize: "14px",
                              color: "#334155",
                              lineHeight: 1.6,
                              whiteSpace: "pre-wrap",
                            }}
                          >
                            {ticket.message}
                          </div>

                          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px 18px", fontSize: "12.5px", color: "#64748b" }}>
                            <span>Student: <strong style={{ color: "#0f172a" }}>{ticket.userName}</strong></span>
                            <span>Email: <strong style={{ color: "#0f172a" }}>{ticket.userEmail}</strong></span>
                            {ticket.collegeName && (
                              <span>College: <strong style={{ color: "#0f172a" }}>{ticket.collegeName}</strong></span>
                            )}
                            <span>Submitted: <strong style={{ color: "#475569" }}>{new Date(ticket.createdAt).toLocaleString("en-IN")}</strong></span>
                          </div>
                        </div>
                      ))}

                      <TablePagination
                        currentPage={safeSupportPage}
                        totalItems={activeTicketsList.length}
                        pageSize={PAGE_SIZE}
                        onPageChange={setSupportPage}
                        itemName={supportSubTab === "open" ? "open queries" : "solved tickets"}
                      />
                    </div>
                  )}
                </div>
              );
            })()}

            {/* ── TAB 7C: SEPARATE FEEDBACK MANAGEMENT WORKSPACE ── */}
            {activeTab === "feedback" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Link href="/myadmin/feedback" className="admin-studio-btn sm" style={{ textDecoration: "none" }}>
                    Open Separate Feedback Page (/myadmin/feedback) ↗
                  </Link>
                </div>
                <AdminFeedbackManager />
              </div>
            )}

            {/* ── TAB 7D: SEPARATE REVIEWS MANAGEMENT WORKSPACE ── */}
            {activeTab === "reviews" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Link href="/myadmin/reviews" className="admin-studio-btn sm" style={{ textDecoration: "none" }}>
                    Open Separate Reviews Page (/myadmin/reviews) ↗
                  </Link>
                </div>
                <AdminReviewsManager />
              </div>
            )}

            {/* ── TAB 7E: VOLUNTEER LOGINS MANAGEMENT ── */}
            {activeTab === "volunteers" && (
              <AdminVolunteersPanel editions={editions} />
            )}

            {/* ── TAB 8: WARNING (SELECTIVE DELETION WITH PASSWORD del@123) ── */}
            {activeTab === "warning" && (() => {
              const warningCollegesList = availableCollegeOptions;
              const warningEmailsList = (smtpInfo?.dispatchedEmails || []) as any[];
              const currentSelectableIds =
                warningSubTab === "teams"
                  ? registrations.map((r) => r.id)
                  : warningSubTab === "colleges"
                  ? warningCollegesList
                  : warningEmailsList.map((e, idx) => e.id || `${e.recipientEmail}-${idx}`);

              const toggleWarningId = (id: string) => {
                setWarningSelectedIds((prev) =>
                  prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                );
              };

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                  {/* Warning Alert Strip */}
                  <div
                    style={{
                      background: "#fef2f2",
                      border: "1.5px solid #fecaca",
                      borderRadius: "18px",
                      padding: "18px 24px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "14px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <div
                        style={{
                          width: "40px",
                          height: "40px",
                          borderRadius: "10px",
                          background: "#dc2626",
                          color: "#ffffff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                          <line x1="12" y1="9" x2="12" y2="13"></line>
                          <line x1="12" y1="17" x2="12.01" y2="17"></line>
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontSize: "15px", fontWeight: 900, color: "#991b1b" }}>
                          Protected Deletion Zone
                        </div>
                        <div style={{ fontSize: "13px", color: "#b91c1c" }}>
                          Select specific Registered Teams, Colleges, or Email Logs below. Deletion requires authorization password verification.
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={warningSelectedIds.length === 0}
                      onClick={() => {
                        setWarningError("");
                        setWarningPasswordInput("");
                        setShowWarningPasswordModal(true);
                      }}
                      className="glacier-btn"
                      style={{
                        padding: "10px 18px",
                        borderRadius: "10px",
                        border: "1.5px solid #dc2626",
                        background: warningSelectedIds.length > 0 ? "#dc2626" : "#f8fafc",
                        color: warningSelectedIds.length > 0 ? "#ffffff" : "#94a3b8",
                        fontSize: "13px",
                        fontWeight: 800,
                        cursor: warningSelectedIds.length > 0 ? "pointer" : "not-allowed",
                      }}
                    >
                      Delete Selected ({warningSelectedIds.length})
                    </button>
                  </div>

                  {warningSuccess && (
                    <div style={{ padding: "12px 18px", borderRadius: "12px", background: "#f0fdf4", border: "1px solid #86efac", color: "#15803d", fontSize: "13.5px", fontWeight: 700 }}>
                      ✓ {warningSuccess}
                    </div>
                  )}

                  {/* Category Switcher + Select All */}
                  <div
                    style={{
                      background: "#ffffff",
                      borderRadius: "18px",
                      border: "1.5px solid #e2e8f0",
                      padding: "16px 22px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      {[
                        { id: "teams", label: `Teams Registered (${registrations.length})` },
                        { id: "colleges", label: `Colleges (${warningCollegesList.length})` },
                        { id: "emails", label: `Email Logs (${warningEmailsList.length})` },
                        { id: "students", label: "Students (Edit / Delete)" },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          className="glacier-btn"
                          onClick={() => {
                            setWarningSubTab(tab.id as any);
                            setWarningSelectedIds([]);
                            setWarningPage(1);
                          }}
                          style={{
                            padding: "9px 16px",
                            borderRadius: "10px",
                            border: warningSubTab === tab.id ? "1.5px solid #7C3AED" : "1.5px solid #e2e8f0",
                            background: warningSubTab === tab.id ? LOGO_GRADIENT : "#f8fafc",
                            color: warningSubTab === tab.id ? "#ffffff" : "#334155",
                            fontSize: "13px",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="glacier-btn"
                        onClick={() => setWarningSelectedIds(currentSelectableIds)}
                        style={{ padding: "8px 14px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#ffffff", color: "#0f172a", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                      >
                        Select All ({currentSelectableIds.length})
                      </button>
                      <button
                        type="button"
                        className="glacier-btn"
                        onClick={() => setWarningSelectedIds([])}
                        style={{ padding: "8px 14px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#ffffff", color: "#64748b", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {/* Selectable Records Container */}
                  <div
                    style={{
                      background: "#ffffff",
                      borderRadius: "20px",
                      border: "1.5px solid #e2e8f0",
                      padding: "20px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {warningSubTab === "teams" &&
                      (registrations.length === 0 ? (
                        <div style={{ padding: "36px", textAlign: "center", color: "#64748b" }}>No teams found.</div>
                      ) : (
                        <>
                          {registrations
                            .slice((warningPage - 1) * WARNING_PAGE_SIZE, warningPage * WARNING_PAGE_SIZE)
                            .map((r) => (
                              <div key={r.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", padding: "10px 12px", borderRadius: "12px", border: "1px solid #f1f5f9", background: "#f8fafc" }}>
                                <AnimatedCheckbox
                                  checked={warningSelectedIds.includes(r.id)}
                                  onChange={() => toggleWarningId(r.id)}
                                  label={`${r.team_name} (${r.id})`}
                                  subLabel={`${formatEventName(r.event_name)} • ${r.college_name} • Leader: ${r.leader_email}`}
                                />
                                <span style={{ fontSize: "12px", fontWeight: 800, color: "#059669" }}>₹{r.amount_paid}</span>
                              </div>
                            ))}
                          <AdminPagination
                            currentPage={warningPage}
                            totalItems={registrations.length}
                            pageSize={WARNING_PAGE_SIZE}
                            onPageChange={setWarningPage}
                          />
                        </>
                      ))}

                    {warningSubTab === "colleges" &&
                      (warningCollegesList.length === 0 ? (
                        <div style={{ padding: "36px", textAlign: "center", color: "#64748b" }}>No colleges found.</div>
                      ) : (
                        <>
                          {warningCollegesList
                            .slice((warningPage - 1) * WARNING_PAGE_SIZE, warningPage * WARNING_PAGE_SIZE)
                            .map((colName) => (
                              <div key={colName} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", padding: "10px 12px", borderRadius: "12px", border: "1px solid #f1f5f9", background: "#f8fafc" }}>
                                <AnimatedCheckbox
                                  checked={warningSelectedIds.includes(colName)}
                                  onChange={() => toggleWarningId(colName)}
                                  label={colName}
                                  subLabel={
                                    collegeCredentials.some((c) => c.collegeName.toLowerCase() === colName.toLowerCase())
                                      ? "Directory entry + College login credentials will be deleted"
                                      : "Directory entry"
                                  }
                                />
                              </div>
                            ))}
                          <AdminPagination
                            currentPage={warningPage}
                            totalItems={warningCollegesList.length}
                            pageSize={WARNING_PAGE_SIZE}
                            onPageChange={setWarningPage}
                          />
                        </>
                      ))}

                    {warningSubTab === "emails" &&
                      (warningEmailsList.length === 0 ? (
                        <div style={{ padding: "36px", textAlign: "center", color: "#64748b" }}>No email transmission logs recorded.</div>
                      ) : (
                        <>
                          {warningEmailsList
                            .slice((warningPage - 1) * WARNING_PAGE_SIZE, warningPage * WARNING_PAGE_SIZE)
                            .map((d, idx) => {
                              const entryId = d.id || `${d.recipientEmail}-${idx}`;
                              return (
                                <div key={entryId} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", padding: "10px 12px", borderRadius: "12px", border: "1px solid #f1f5f9", background: "#f8fafc" }}>
                                  <AnimatedCheckbox
                                    checked={warningSelectedIds.includes(entryId)}
                                    onChange={() => toggleWarningId(entryId)}
                                    label={`${d.recipientEmail} — ${d.subject || "Email Dispatch"}`}
                                    subLabel={`Sent: ${d.timestamp ? new Date(d.timestamp).toLocaleString("en-IN") : "Unknown"} • Status: ${d.status || "sent"}`}
                                  />
                                </div>
                              );
                            })}
                          <AdminPagination
                            currentPage={warningPage}
                            totalItems={warningEmailsList.length}
                            pageSize={WARNING_PAGE_SIZE}
                            onPageChange={setWarningPage}
                          />
                        </>
                      ))}

                    {warningSubTab === "students" && (
                      <AdminWarningStudentsPanel />
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Warning Password Authorization Modal (Password: del@123) */}
            {showWarningPasswordModal && (
              <div
                onClick={() => setShowWarningPasswordModal(false)}
                style={{
                  position: "fixed",
                  inset: 0,
                  zIndex: 99999,
                  background: "rgba(15, 23, 42, 0.62)",
                  backdropFilter: "blur(12px)",
                  WebkitBackdropFilter: "blur(12px)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "20px",
                }}
              >
                <div
                  className="modal-animate-in"
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    background: "#ffffff",
                    borderRadius: "24px",
                    border: "1.5px solid #fecaca",
                    maxWidth: "440px",
                    width: "100%",
                    padding: "28px 30px",
                    boxShadow: "0 28px 70px rgba(15, 23, 42, 0.3)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 800, padding: "4px 10px", borderRadius: "6px", background: "#dc2626", color: "#ffffff", textTransform: "uppercase" }}>
                      Deletion Confirmation
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowWarningPasswordModal(false)}
                      style={{ background: "transparent", border: "none", fontSize: "18px", color: "#64748b", cursor: "pointer" }}
                    >
                      ✕
                    </button>
                  </div>

                  <h3 style={{ fontSize: "19px", fontWeight: 900, color: "#0f172a", margin: "0 0 8px 0" }}>
                    Confirm Permanent Deletion
                  </h3>
                  <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px 0", lineHeight: 1.5 }}>
                    You are about to permanently delete <strong>{warningSelectedIds.length}</strong> selected{" "}
                    <strong>{warningSubTab}</strong> record(s). Enter the deletion authorization password to proceed.
                  </p>

                  {warningError && (
                    <div style={{ padding: "10px 14px", borderRadius: "8px", background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", fontSize: "12.5px", fontWeight: 700, marginBottom: "12px" }}>
                      {warningError}
                    </div>
                  )}

                  <form onSubmit={handleConfirmWarningDelete} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", marginBottom: "6px" }}>
                        Authorization Password *
                      </label>
                      <input
                        type="password"
                        required
                        autoFocus
                        placeholder="Enter deletion password..."
                        value={warningPasswordInput}
                        onChange={(e) => setWarningPasswordInput(e.target.value)}
                        style={{
                          width: "100%",
                          height: "44px",
                          padding: "0 14px",
                          borderRadius: "10px",
                          border: "1.5px solid #cbd5e1",
                          fontSize: "14px",
                          outline: "none",
                        }}
                      />
                    </div>

                    <div style={{ display: "flex", gap: "10px" }}>
                      <button
                        type="submit"
                        disabled={warningDeleting}
                        className="glacier-btn"
                        style={{
                          flex: 1,
                          height: "44px",
                          borderRadius: "10px",
                          border: "1.5px solid #dc2626",
                          background: "#dc2626",
                          color: "#ffffff",
                          fontSize: "13.5px",
                          fontWeight: 800,
                          cursor: warningDeleting ? "wait" : "pointer",
                        }}
                      >
                        {warningDeleting ? "Deleting..." : "Verify & Delete Permanently"}
                      </button>
                      <button
                        type="button"
                        className="glacier-btn"
                        onClick={() => setShowWarningPasswordModal(false)}
                        style={{
                          padding: "0 18px",
                          height: "44px",
                          borderRadius: "10px",
                          border: "1.5px solid #cbd5e1",
                          background: "#ffffff",
                          color: "#475569",
                          fontSize: "13px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
