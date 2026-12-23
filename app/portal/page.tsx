"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { resolveDocUrl } from "@/lib/docUrl";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { EventEditionRecord } from "@/lib/editions";
import CustomSelect from "@/components/CustomSelect";
import { UghamLoader } from "@/components/UghamLoader";
import RoundCountdown, { SequentialEventTimer, HACKPICK_PHASES, SHEPITCH_PHASES } from "@/components/RoundCountdown";
import EventCalendarView, { type CalendarMilestone } from "@/components/EventCalendarView";
import MobileMenuDropdown from "@/components/MobileMenuDropdown";
import QrCodeImage from "@/components/QrCodeImage";

interface RoundSubmissions {
  round1?: {
    domain?: string;
    problemStatement?: string;
    pptLink?: string;
    videoLink?: string;
    drivePublicConfirmed?: boolean;
    submittedAt?: string;
  };
  round2?: {
    prototypeLink?: string;
    pptLink?: string;
    videoLink?: string;
    drivePublicConfirmed?: boolean;
    submittedAt?: string;
  };
  round3?: { deckLink?: string; notes?: string; submittedAt?: string };
}

interface RegisteredEvent {
  id: string;
  event_name: string;
  track?: string;
  team_category?: "Regular Team" | "Women's Only Team";
  team_code?: string;
  problem_statement?: string;
  domain: string;
  team_name: string;
  leader_name: string;
  leader_email: string;
  mobile: string;
  college_name: string;
  year_of_study: string;
  department: string;
  team_size: number;
  amount_paid: number;
  payment_id: string;
  members: Array<{ name: string; email: string; phone?: string; role?: string }>;
  created_at: string;
  round_status?: string;
  internship_selected?: boolean;
  internship_reason?: string;
  jury_feedback?: string;
  is_past_event?: boolean;
  certificate_issued?: boolean;
  certificate_title?: string;
  certificate_issued_at?: string;
  checkin_id?: string;
  attendance_checked_in?: boolean;
  attendance_checked_in_at?: string;
  presentation_schedule?: {
    slotTime?: string;
    juryName?: string;
    roomName?: string;
    tableNumber?: string;
  };
  round_submissions?: RoundSubmissions;
}

interface PortalUser {
  email: string;
  name: string;
  college: string;
  department: string;
  yearOfStudy: string;
  registrations: RegisteredEvent[];
}

type PortalTab = "dashboard" | "my-events" | "certificates" | "support" | "feedback";
type ActivityMenuOption =
  | "my-events"
  | "my-sessions"
  | "my-internships"
  | "my-projects"
  | "my-trainings"
  | "my-courses";

const ACTIVITY_DROPDOWN_OPTIONS: Array<{ value: ActivityMenuOption; label: string; subtitle: string }> = [
  { value: "my-events", label: "My Events", subtitle: "Competitions, pitch rounds & hackathon deliverables" },
  { value: "my-sessions", label: "My Sessions", subtitle: "Live mentorship rooms, fireside talks & expert workshops" },
  { value: "my-internships", label: "My Internships", subtitle: "Shortlisted product & venture internship tracks" },
  { value: "my-projects", label: "My Projects", subtitle: "Team prototypes, GitHub milestones & Jury reviews" },
  { value: "my-trainings", label: "My Trainings", subtitle: "Hands-on bootcamps & technical build sprints" },
  { value: "my-courses", label: "My Courses", subtitle: "Curated founder & engineering micro-credentials" },
];

const SUPPORT_CATEGORY_OPTIONS = [
  { value: "Event Rounds & Submissions", label: "Event Rounds & Submissions" },
  { value: "Payment & Registration", label: "Payment & Registration" },
  { value: "Certificates & Internships", label: "Certificates & Internships" },
  { value: "Technical Issue", label: "Technical / Portal Issue" },
  { value: "General Event Query", label: "General Event Query" },
];

const FEEDBACK_CATEGORY_OPTIONS = [
  { value: "Event Experience", label: "Overall Event Experience" },
  { value: "Mentorship & Jury", label: "Mentorship & Jury Evaluation" },
  { value: "Platform & Portal", label: "Portal & Submission Experience" },
  { value: "Workshops & Sessions", label: "Workshops & Community Support" },
];

const LOGO_GRADIENT = "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)";

function getActiveStepIndex(roundStatus?: string): number {
  const s = (roundStatus || "").toLowerCase();
  if (s.includes("winner") || s.includes("round 4") || s.includes("round 3 / 4")) return 3;
  if (s.includes("round 3")) return 2;
  if (s.includes("round 2")) return 1;
  return 0;
}

function getEventDisplayTitle(raw: string, editions: EventEditionRecord[]): string {
  const matched = editions.find((e) => e.slug === raw);
  if (matched) return matched.title;
  if (raw === "shepitch_coimbatore") return "ShePitch Coimbatore Edition";
  if (raw === "shepitch_chennai" || raw === "shepitch") return "ShePitch Chennai Edition 2";
  if (raw === "hackpick") return "HackPick 2026";
  if (raw.startsWith("shepitch_chennai_edition_")) {
    return `ShePitch Chennai Edition ${raw.replace("shepitch_chennai_edition_", "")}`;
  }
  if (raw.startsWith("hackpick_edition_")) {
    return `HackPick Edition ${raw.replace("hackpick_edition_", "")}`;
  }
  return raw.replace(/_/g, " ");
}

export default function ParticipantPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<PortalTab>("dashboard");
  const [activityMenu, setActivityMenu] = useState<ActivityMenuOption>("my-events");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [showRoundsPanel, setShowRoundsPanel] = useState(true);
  const [editions, setEditions] = useState<EventEditionRecord[]>([]);

  // Per-event Support Desk states
  const [supportTickets, setSupportTickets] = useState<any[]>([]);
  const [supportEventSlug, setSupportEventSlug] = useState<string>("hackpick");
  const [supportFilterEvent, setSupportFilterEvent] = useState<string>("all");
  const [supportCategory, setSupportCategory] = useState<string>("Event Rounds & Submissions");
  const [supportTitle, setSupportTitle] = useState<string>("");
  const [supportMessage, setSupportMessage] = useState<string>("");
  const [submittingTicket, setSubmittingTicket] = useState<boolean>(false);
  const [supportNotice, setSupportNotice] = useState<string>("");

  // Feedback & Review states
  const [feedbackList, setFeedbackList] = useState<any[]>([]);
  const [feedbackEventSlug, setFeedbackEventSlug] = useState<string>("hackpick");
  const [feedbackCategory, setFeedbackCategory] = useState<string>("Event Experience");
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackComment, setFeedbackComment] = useState<string>("");
  const [submittingFeedback, setSubmittingFeedback] = useState<boolean>(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string>("");

  // Deliverable submission modal
  const [submissionModal, setSubmissionModal] = useState<{
    regId: string;
    eventSlug: string;
    eventTitle: string;
    roundNumber: number;
    roundLabel: string;
  } | null>(null);
  const [primaryLink, setPrimaryLink] = useState("");
  const [secondaryLink, setSecondaryLink] = useState("");
  const [subDomain, setSubDomain] = useState("");
  const [subProblem, setSubProblem] = useState("");
  const [drivePublicConfirmed, setDrivePublicConfirmed] = useState(true);
  const [submissionNotes, setSubmissionNotes] = useState("");
  const [submittingLinks, setSubmittingLinks] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);

  // New Student Event Workspace Sub-views, Team Code Join, Round Results & Calendar
  const [eventSubTab, setEventSubTab] = useState<"rounds" | "results" | "checkin" | "calendar">("rounds");
  const [roundResults, setRoundResults] = useState<{
    round1: Array<{ teamId: string; teamName: string; college: string; domain: string; teamCategory?: string }>;
    round2: Array<{ teamId: string; teamName: string; college: string; domain: string; teamCategory?: string }>;
    round3: Array<{ teamId: string; teamName: string; college: string; domain: string; teamCategory?: string }>;
  }>({ round1: [], round2: [], round3: [] });
  const [workCalendar, setWorkCalendar] = useState<Array<{ id: string; date: string; title: string; tag?: string; notes?: string }>>([]);
  const [newCalDate, setNewCalDate] = useState("");
  const [newCalTitle, setNewCalTitle] = useState("");
  const [newCalNotes, setNewCalNotes] = useState("");
  const [savingCal, setSavingCal] = useState(false);
  const [showJoinTeamForm, setShowJoinTeamForm] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [joinMemberName, setJoinMemberName] = useState("");
  const [joinMemberEmail, setJoinMemberEmail] = useState("");
  const [joinMemberPhone, setJoinMemberPhone] = useState("");
  const [joiningTeam, setJoiningTeam] = useState(false);
  const [joinTeamFeedback, setJoinTeamFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [teamInviteMode, setTeamInviteMode] = useState<"invite" | "join" | "invitations">("invite");
  const [teamInvites, setTeamInvites] = useState<any[]>([]);
  const [respondingInviteId, setRespondingInviteId] = useState<string | null>(null);
  const [showBigQrModal, setShowBigQrModal] = useState(false);

  // First-Login Change Password Prompt Modal
  const [showFirstLoginPwModal, setShowFirstLoginPwModal] = useState(false);
  const [flNewPass, setFlNewPass] = useState("");
  const [flConfirmPass, setFlConfirmPass] = useState("");
  const [flBusy, setFlBusy] = useState(false);
  const [flErr, setFlErr] = useState("");
  const [flMsg, setFlMsg] = useState("");

  // Standalone Join Team by Team Code Modal (for newly signed-up students with 0 active events)
  const [showStandaloneJoinModal, setShowStandaloneJoinModal] = useState(false);
  const [standaloneCode, setStandaloneCode] = useState("");
  const [standalonePhone, setStandalonePhone] = useState("");
  const [standaloneBusy, setStandaloneBusy] = useState(false);
  const [standaloneFeedback, setStandaloneFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem("ugham_needs_pw_change") === "1") {
      setShowFirstLoginPwModal(true);
    }
  }, []);

  const loadTeamInvites = async (email: string) => {
    try {
      const res = await fetch(`/api/portal/team-invite?email=${encodeURIComponent(email)}`);
      const d = await res.json();
      if (d?.success && Array.isArray(d.invites)) setTeamInvites(d.invites);
    } catch {}
  };

  // Certificate preview modal
  const [previewCertificate, setPreviewCertificate] = useState<RegisteredEvent | null>(null);

  useEffect(() => {
    const syncTab = () => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get("tab") || "dashboard";
        if (tab === "my-events" || tab === "past-events" || tab === "my-activities") {
          setActiveTab("my-events");
        } else if (tab === "certificates") {
          setActiveTab("certificates");
        } else if (tab === "support") {
          setActiveTab("support");
        } else if (tab === "feedback") {
          setActiveTab("feedback");
        } else {
          setActiveTab("dashboard");
        }
      }
    };
    syncTab();

    const handleTabEvent = (e: any) => {
      if (e?.detail === "my-events" || e?.detail === "past-events" || e?.detail === "my-activities") {
        setActiveTab("my-events");
      } else if (e?.detail === "certificates") {
        setActiveTab("certificates");
      } else if (e?.detail === "support") {
        setActiveTab("support");
      } else if (e?.detail === "feedback") {
        setActiveTab("feedback");
      } else if (e?.detail === "dashboard" || e?.detail === "current-events") {
        setActiveTab("dashboard");
      } else {
        syncTab();
      }
    };

    window.addEventListener("ugham_portal_tab_change", handleTabEvent);
    window.addEventListener("popstate", syncTab);
    return () => {
      window.removeEventListener("ugham_portal_tab_change", handleTabEvent);
      window.removeEventListener("popstate", syncTab);
    };
  }, []);

  useEffect(() => {
    fetch("/api/events/editions")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.editions)) {
          setEditions(data.editions);
          if (data.editions[0]?.slug) {
            setSupportEventSlug(data.editions[0].slug);
            setFeedbackEventSlug(data.editions[0].slug);
          }
        }
      })
      .catch(() => {});
  }, []);

  const loadStudentSupportAndFeedback = async (email: string) => {
    try {
      const [supRes, fbRes] = await Promise.all([
        fetch(`/api/support-queries?email=${encodeURIComponent(email)}`),
        fetch(`/api/feedback?email=${encodeURIComponent(email)}`),
      ]);
      const [supData, fbData] = await Promise.all([
        supRes.json().catch(() => null),
        fbRes.json().catch(() => null),
      ]);
      if (supData?.success && Array.isArray(supData.queries)) setSupportTickets(supData.queries);
      if (fbData?.success && Array.isArray(fbData.feedback)) setFeedbackList(fbData.feedback);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    const raw = sessionStorage.getItem("ugham_portal_user");
    if (!raw) {
      router.push("/login");
      return;
    }

    try {
      const parsed: PortalUser = JSON.parse(raw);
      setUser(parsed);

      if (parsed.email) {
        void loadStudentSupportAndFeedback(parsed.email);
        Promise.all([
          fetch(`/api/portal/registrations?email=${encodeURIComponent(parsed.email)}`).then((r) => r.json()),
          fetch(`/api/portal/profile?email=${encodeURIComponent(parsed.email)}`).then((r) => r.json()),
        ])
          .then(([regData, profData]) => {
            const p = profData?.success && profData.profile ? profData.profile : null;
            if (p && Array.isArray(p.workCalendar)) {
              setWorkCalendar(p.workCalendar);
            }
            const updatedUser = {
              ...parsed,
              name: p?.name || parsed.name,
              college: p?.college || parsed.college,
              department: p?.department || parsed.department,
              preferredDomain: p?.preferredDomain || (parsed as any).preferredDomain,
              registrations:
                regData?.success && Array.isArray(regData.registrations)
                  ? regData.registrations
                  : parsed.registrations,
            };
            setUser(updatedUser);
            sessionStorage.setItem("ugham_portal_user", JSON.stringify(updatedUser));
          })
          .catch((err) => console.error("Error refreshing portal data:", err));
      }
    } catch {
      router.push("/login");
    } finally {
      setLoading(false);
    }
    const onAuthChange = () => {
      try {
        const refreshed = sessionStorage.getItem("ugham_portal_user");
        if (refreshed) setUser(JSON.parse(refreshed));
      } catch {}
    };
    window.addEventListener("ugham_auth_change", onAuthChange);
    return () => window.removeEventListener("ugham_auth_change", onAuthChange);
  }, [router]);

  const loadRoundResults = async (eventSlug: string) => {
    try {
      const res = await fetch(`/api/portal/results?event=${encodeURIComponent(eventSlug || "")}`);
      const data = await res.json();
      if (data.success && data.rounds) {
        setRoundResults(data.rounds);
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    if (user?.email) {
      void loadTeamInvites(user.email);
    }
    if (user?.registrations?.length) {
      const firstActive = user.registrations.find((r) => !r.is_past_event) || user.registrations[0];
      if (firstActive?.event_name) {
        void loadRoundResults(firstActive.event_name);
      }
    } else {
      void loadRoundResults("hackpick");
    }
  }, [user]);

  const handleAddCalendarEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email || !newCalDate || !newCalTitle.trim()) return;
    setSavingCal(true);
    const updated = [
      ...workCalendar,
      {
        id: "cal-" + Date.now(),
        date: newCalDate,
        title: newCalTitle.trim(),
        tag: "Work / Event",
        notes: newCalNotes.trim() || undefined,
      },
    ].sort((a, b) => a.date.localeCompare(b.date));
    try {
      await fetch("/api/portal/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, workCalendar: updated }),
      });
      setWorkCalendar(updated);
      setNewCalDate("");
      setNewCalTitle("");
      setNewCalNotes("");
    } finally {
      setSavingCal(false);
    }
  };

  const handleJoinTeamByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim() || !user) return;
    setJoiningTeam(true);
    setJoinTeamFeedback(null);
    try {
      const isInviteMode = teamInviteMode === "invite";
      const res = await fetch("/api/portal/team-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: isInviteMode ? "invite" : "request_join",
          teamCode: joinCodeInput.trim(),
          fromName: user.name,
          fromEmail: user.email,
          targetName: isInviteMode ? joinMemberName.trim() : "",
          targetEmail: isInviteMode ? joinMemberEmail.trim() : "",
          targetPhone: joinMemberPhone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setJoinTeamFeedback({ ok: false, msg: data.error || "Unable to send team invite/request." });
      } else {
        setJoinTeamFeedback({
          ok: true,
          msg: isInviteMode
            ? `Invitation sent to ${joinMemberEmail.trim()}! They can accept it from their portal.`
            : `Join request sent to Team ${data.invite?.teamName || joinCodeInput}!`,
        });
        setJoinMemberName("");
        setJoinMemberEmail("");
        setJoinMemberPhone("");
        await loadTeamInvites(user.email);
      }
    } catch (err: any) {
      setJoinTeamFeedback({ ok: false, msg: err.message || "Connection error." });
    } finally {
      setJoiningTeam(false);
    }
  };

  const handleRespondInvite = async (inviteId: string, decision: "accept" | "decline") => {
    if (!user) return;
    setRespondingInviteId(inviteId);
    try {
      const res = await fetch("/api/portal/team-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "respond", inviteId, decision }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setJoinTeamFeedback({ ok: false, msg: data.error || "Could not process invitation." });
      } else {
        setJoinTeamFeedback({
          ok: true,
          msg: decision === "accept" ? "Invitation accepted! Squad roster updated." : "Invitation declined.",
        });
        if (data.registration) {
          const exists = user.registrations.some((r) => r.id === data.registration.id);
          const updatedRegs = exists
            ? user.registrations.map((r) => (r.id === data.registration.id ? data.registration : r))
            : [data.registration, ...user.registrations];
          const nextUser = { ...user, registrations: updatedRegs };
          setUser(nextUser);
          sessionStorage.setItem("ugham_portal_user", JSON.stringify(nextUser));
        }
        await loadTeamInvites(user.email);
      }
    } finally {
      setRespondingInviteId(null);
    }
  };

  const switchPortalTab = (tab: PortalTab) => {
    setActiveTab(tab);
    const targetUrl = tab === "dashboard" ? "/portal" : `/portal?tab=${tab}`;
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", targetUrl);
      window.dispatchEvent(new CustomEvent("ugham_portal_tab_change", { detail: tab }));
    }
  };

  const handleOpenSubmissionModal = (reg: RegisteredEvent, roundNumber: number, roundLabel: string) => {
    const subs = reg.round_submissions || {};
    if (roundNumber === 1) {
      setPrimaryLink(subs.round1?.pptLink || "");
      setSecondaryLink(subs.round1?.videoLink || "");
      setSubDomain(subs.round1?.domain || reg.domain || "AI & ML");
      setSubProblem(subs.round1?.problemStatement || reg.problem_statement || "");
      setDrivePublicConfirmed(true);
      setSubmissionNotes("");
    } else if (roundNumber === 2) {
      setPrimaryLink(subs.round2?.pptLink || subs.round2?.prototypeLink || "");
      setSecondaryLink(subs.round2?.videoLink || "");
      setDrivePublicConfirmed(true);
      setSubmissionNotes("");
    } else {
      setPrimaryLink(subs.round3?.deckLink || "");
      setSecondaryLink("");
      setDrivePublicConfirmed(true);
      setSubmissionNotes(subs.round3?.notes || "");
    }
    setSubmissionSuccess(false);
    setSubmissionModal({
      regId: reg.id,
      eventSlug: reg.event_name,
      eventTitle: getEventDisplayTitle(reg.event_name, editions),
      roundNumber,
      roundLabel,
    });
  };

  const handleRoundLinksSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submissionModal || !primaryLink.trim() || !user) return;
    setSubmittingLinks(true);

    try {
      const res = await fetch("/api/portal/submit-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: submissionModal.regId,
          roundNumber: submissionModal.roundNumber,
          primaryLink: primaryLink.trim(),
          secondaryLink: secondaryLink.trim(),
          domain: subDomain.trim(),
          problemStatement: subProblem.trim(),
          drivePublicConfirmed,
          notes: submissionNotes.trim(),
        }),
      });
      const data = await res.json();
      if (data.success && data.registration) {
        const updatedRegs = user.registrations.map((r) =>
          r.id === submissionModal.regId ? data.registration : r
        );
        const updatedUser = { ...user, registrations: updatedRegs };
        setUser(updatedUser);
        sessionStorage.setItem("ugham_portal_user", JSON.stringify(updatedUser));
        setSubmissionSuccess(true);
        setTimeout(() => {
          setSubmissionModal(null);
          setSubmissionSuccess(false);
          setPrimaryLink("");
          setSecondaryLink("");
          setSubmissionNotes("");
        }, 1500);
      }
    } catch (err) {
      console.error("Failed to save round submission:", err);
    } finally {
      setSubmittingLinks(false);
    }
  };

  if (loading) {
    return (
      <main style={{ minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <UghamLoader label="Loading Student Portal..." />
      </main>
    );
  }

  if (!user) return null;

  const allRegistrations = user.registrations || [];
  const activeRegistrations = allRegistrations.filter((r) => !r.is_past_event);
  const pastRegistrations = allRegistrations.filter((r) => r.is_past_event);
  const certificateRecords = allRegistrations.filter((r) => r.certificate_issued);

  const currentSelectedEvent =
    activeRegistrations.find((r) => r.id === selectedEventId) || activeRegistrations[0] || null;

  return (
    <main
      className="portal-main-shell"
      style={{
        minHeight: "100vh",
        background: "#f8fafc",
        padding: "152px 24px 80px",
        position: "relative",
        overflowX: "hidden",
        width: "100%",
        maxWidth: "100%",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: "1380px", margin: "0 auto", position: "relative", zIndex: 1 }}>
        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* VIEW 1: HOME (SPLIT HERO WELCOME BOX + SUMMARY)                */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {activeTab === "dashboard" && (
          <div className="step-animate-in" style={{ display: "flex", flexDirection: "column", gap: "26px" }}>
            {/* Expanded Hero Welcome Box with Right-Side Visual Panel */}
            <div
              className="portal-hero-card"
              style={{
                background: "linear-gradient(135deg, #1e1b4b 0%, #0f172a 60%, #170e36 100%)",
                borderRadius: "26px",
                padding: "clamp(28px, 4.5vw, 46px)",
                minHeight: "360px",
                color: "#ffffff",
                boxShadow: "0 20px 50px rgba(15, 23, 42, 0.16)",
                position: "relative",
                overflow: "hidden",
                border: "1px solid rgba(167, 139, 250, 0.2)",
                width: "100%",
                boxSizing: "border-box",
              }}
            >
              <div className="portal-welcome-hero-grid">
                {/* Left: Student Identity, CTA & Metrics */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "22px" }}>
                  <div>
                    <h1 style={{ fontSize: "clamp(26px, 4vw, 38px)", fontWeight: 900, margin: "0 0 10px 0", lineHeight: 1.15 }}>
                      Welcome, {user.name}
                    </h1>
                    {(user.college || user.department || user.yearOfStudy) && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 14px", color: "#cbd5e1", fontSize: "14px", marginBottom: "14px" }}>
                        {user.college && <span>{user.college}</span>}
                        {user.college && (user.department || user.yearOfStudy) && <span>•</span>}
                        {(user.department || user.yearOfStudy) && (
                          <span>
                            {user.department}
                            {user.yearOfStudy ? ` (${user.yearOfStudy})` : ""}
                          </span>
                        )}
                      </div>
                    )}
                    <p style={{ color: "rgba(226, 232, 240, 0.85)", fontSize: "14.5px", lineHeight: 1.65, maxWidth: "520px", margin: 0 }}>
                      Track your live competition rounds, submit prototype and pitch deliverables, join event communities, and download verified certificates from one executive workspace.
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => switchPortalTab("my-events")}
                      className="glacier-btn"
                      style={{
                        padding: "12px 24px",
                        borderRadius: "12px",
                        background: LOGO_GRADIENT,
                        color: "#ffffff",
                        border: "1.5px solid transparent",
                        fontSize: "13.5px",
                        fontWeight: 800,
                        cursor: "pointer",
                        boxShadow: "0 8px 24px rgba(124, 58, 237, 0.35)",
                      }}
                    >
                      View My Activities →
                    </button>
                    <button
                      type="button"
                      onClick={() => switchPortalTab("certificates")}
                      className="glacier-btn"
                      style={{
                        padding: "12px 20px",
                        borderRadius: "12px",
                        background: "rgba(255, 255, 255, 0.1)",
                        border: "1.5px solid rgba(255, 255, 255, 0.24)",
                        color: "#ffffff",
                        fontSize: "13.5px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      Certificates ({certificateRecords.length})
                    </button>
                    <Link
                      href="/portal/profile"
                      className="glacier-btn"
                      style={{
                        padding: "12px 20px",
                        borderRadius: "12px",
                        background: "rgba(255, 255, 255, 0.1)",
                        border: "1.5px solid rgba(255, 255, 255, 0.24)",
                        color: "#ffffff",
                        fontSize: "13.5px",
                        fontWeight: 800,
                        textDecoration: "none",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      My Profile →
                    </Link>
                    {activeRegistrations.some((r) => {
                      const isSp = (r.event_name || "").toLowerCase().includes("shepitch");
                      const r1Start = new Date(isSp ? "2027-03-01T09:00:00+05:30" : "2027-01-22T09:00:00+05:30").getTime();
                      return Date.now() < r1Start;
                    }) && (
                      <Link
                        href="/portal/refund"
                        className="glacier-btn"
                        style={{
                          padding: "14px 28px",
                          borderRadius: "12px",
                          background: "linear-gradient(135deg, rgba(225, 29, 72, 0.9) 0%, rgba(190, 18, 60, 0.95) 100%)",
                          border: "1.5px solid rgba(254, 205, 211, 0.55)",
                          color: "#ffffff",
                          fontSize: "15px",
                          fontWeight: 900,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          boxShadow: "0 10px 26px rgba(225, 29, 72, 0.35)",
                        }}
                      >
                        <span>Raise Refund →</span>
                      </Link>
                    )}
                  </div>

                  {/* Left Box: Current Active Event or Upcoming Event Spotlight with Direct Rounds CTA */}
                  {(() => {
                    const spotlightReg = activeRegistrations[0];
                    const nextEd = editions.find((e) => e.status === "active") || editions[0];
                    if (spotlightReg) {
                      const evTitle = getEventDisplayTitle(spotlightReg.event_name, editions);
                      const isHpEv = evTitle.toLowerCase().includes("hackpick");
                      const publishedStatus = (spotlightReg as any).round_published
                        ? (spotlightReg as any).published_round_status || spotlightReg.round_status
                        : "";
                      const statusDisplay = publishedStatus || spotlightReg.round_status || "Round 1 — Evaluation Pending";
                      const statusLower = String(statusDisplay).toLowerCase();
                      const isNotSelected = statusLower.includes("not selected") || statusLower.includes("reject");
                      const isSelected =
                        !isNotSelected &&
                        (statusLower.includes("selected") ||
                          statusLower.includes("round 2") ||
                          statusLower.includes("round 3") ||
                          statusLower.includes("finale") ||
                          statusLower.includes("winner"));
                      const statusBadgeColor = isNotSelected
                        ? "#fca5a5"
                        : isSelected
                        ? "#86efac"
                        : "#fde68a";
                      const statusBadgeBg = isNotSelected
                        ? "rgba(239, 68, 68, 0.18)"
                        : isSelected
                        ? "rgba(34, 197, 94, 0.18)"
                        : "rgba(245, 158, 11, 0.18)";
                      const statusLabel = isNotSelected
                        ? "Not Selected"
                        : isSelected
                        ? "Selected / Shortlisted"
                        : "Under Review";
                      return (
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                          <div
                            style={{
                              padding: "16px 18px",
                              borderRadius: "16px",
                              background: "rgba(255, 255, 255, 0.08)",
                              border: isHpEv
                                ? "1.5px solid rgba(96, 165, 250, 0.4)"
                                : "1.5px solid rgba(244, 114, 182, 0.4)",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              flexWrap: "wrap",
                              gap: "12px",
                            }}
                          >
                            <div>
                              <span
                                style={{
                                  fontSize: "10px",
                                  fontWeight: 800,
                                  letterSpacing: "0.08em",
                                  textTransform: "uppercase",
                                  color: isHpEv ? "#93c5fd" : "#f9a8d4",
                                  display: "block",
                                  marginBottom: "4px",
                                }}
                              >
                                Current Enrolled Event • {spotlightReg.round_status || "Round 1 Active"}
                              </span>
                              <strong style={{ fontSize: "16px", color: "#ffffff", display: "block" }}>
                                {evTitle}
                              </strong>
                              <span style={{ fontSize: "12.5px", color: "#cbd5e1" }}>
                                Squad: <strong style={{ color: "#ffffff" }}>{spotlightReg.team_name}</strong> • {spotlightReg.domain}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedEventId(spotlightReg.id);
                                setEventSubTab("rounds");
                                setShowRoundsPanel(true);
                                switchPortalTab("my-events");
                              }}
                              style={{
                                padding: "10px 16px",
                                borderRadius: "10px",
                                background: isHpEv ? "linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)" : LOGO_GRADIENT,
                                border: "none",
                                color: "#ffffff",
                                fontSize: "12.5px",
                                fontWeight: 800,
                                cursor: "pointer",
                                whiteSpace: "nowrap",
                              }}
                            >
                              Open Rounds Page →
                            </button>
                          </div>

                          {/* Current Round Update Status Box */}
                          <div
                            style={{
                              padding: "14px 18px",
                              borderRadius: "14px",
                              background: "rgba(15, 23, 42, 0.42)",
                              border: `1.5px solid ${statusBadgeBg.replace("0.18", "0.55")}`,
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              flexWrap: "wrap",
                              gap: "10px",
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <span
                                style={{
                                  fontSize: "10px",
                                  fontWeight: 800,
                                  letterSpacing: "0.08em",
                                  textTransform: "uppercase",
                                  color: "#cbd5e1",
                                  display: "block",
                                  marginBottom: "3px",
                                }}
                              >
                                Current Round Update
                              </span>
                              <strong style={{ fontSize: "14.5px", color: "#ffffff", display: "block" }}>
                                {statusDisplay}
                              </strong>
                              {spotlightReg.jury_feedback && (
                                <span style={{ fontSize: "12px", color: "#cbd5e1", display: "block", marginTop: "3px" }}>
                                  Feedback: {spotlightReg.jury_feedback}
                                </span>
                              )}
                            </div>
                            <span
                              style={{
                                padding: "6px 12px",
                                borderRadius: "999px",
                                background: statusBadgeBg,
                                color: statusBadgeColor,
                                border: `1px solid ${statusBadgeColor}55`,
                                fontSize: "11.5px",
                                fontWeight: 800,
                                whiteSpace: "nowrap",
                              }}
                            >
                              {statusLabel}
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div
                        style={{
                          padding: "16px 18px",
                          borderRadius: "16px",
                          background: "rgba(255, 255, 255, 0.08)",
                          border: "1.5px solid rgba(192, 132, 252, 0.35)",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "12px",
                        }}
                      >
                        <div>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 800,
                              letterSpacing: "0.08em",
                              textTransform: "uppercase",
                              color: "#f0abfc",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Upcoming Event • Registration Open
                          </span>
                          <strong style={{ fontSize: "16px", color: "#ffffff", display: "block" }}>
                            {nextEd?.title || "HackPick Chennai Edition"}
                          </strong>
                          <span style={{ fontSize: "12.5px", color: "#cbd5e1" }}>
                            {nextEd?.scheduleNote || "Register your squad to unlock rounds & deliverables"}
                          </span>
                        </div>
                        <Link
                          href={nextEd ? `/register?event=${encodeURIComponent(nextEd.slug)}` : "/events-hub"}
                          style={{
                            padding: "10px 16px",
                            borderRadius: "10px",
                            background: LOGO_GRADIENT,
                            color: "#ffffff",
                            fontSize: "12.5px",
                            fontWeight: 800,
                            textDecoration: "none",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Go to Rounds Hub →
                        </Link>
                      </div>
                    );
                  })()}
                </div>

                {/* Right: Calendar + Dynamic Next-Round / Upcoming Event Timer */}
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ padding: "12px 14px", borderRadius: "14px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)" }}>
                    <span style={{ fontSize: "10px", fontWeight: 800, color: "#f0abfc", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "6px" }}>
                      {activeRegistrations.length > 0 ? "YOUR NEXT ROUND TIMER" : "UPCOMING EVENT TIMER"}
                    </span>
                    <SequentialEventTimer
                      phases={
                        activeRegistrations[0]?.event_name?.includes("shepitch")
                          ? SHEPITCH_PHASES
                          : HACKPICK_PHASES
                      }
                      accentColor="#C026D3"
                    />
                  </div>

                  <EventCalendarView
                    darkSurface
                    milestones={[
                      { id: "h-r1s", date: "2027-01-22", title: "Round 1 Starts", type: "event", notes: "HackPick Round 1 PPT Submission opens" },
                      { id: "h-r1e", date: "2027-01-25", title: "Round 1 Ends", type: "event", notes: "Upload Google Drive PPT link" },
                      { id: "h-r2s", date: "2027-02-01", title: "Round 2 Starts", type: "event", notes: "Prototype PPT + Video Submission" },
                      { id: "h-r3f", date: "2027-02-27", title: "Grand Finale", type: "event", notes: "Offline Prototype Showcase" },
                      ...workCalendar.map((w) => ({
                        id: w.id,
                        date: w.date,
                        title: w.title,
                        type: "personal" as const,
                        notes: w.notes,
                      })),
                    ]}
                  />
                </div>
              </div>

              {/* Essential Summary Strip */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  gap: "16px",
                  marginTop: "28px",
                  paddingTop: "22px",
                  borderTop: "1px solid rgba(255, 255, 255, 0.14)",
                }}
              >
                <div>
                  <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase", display: "block" }}>
                    Active Events
                  </span>
                  <strong style={{ fontSize: "24px", color: "#ffffff" }}>{activeRegistrations.length}</strong>
                </div>
                <div>
                  <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase", display: "block" }}>
                    Past Events
                  </span>
                  <strong style={{ fontSize: "24px", color: "#cbd5e1" }}>{pastRegistrations.length}</strong>
                </div>
                <div>
                  <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase", display: "block" }}>
                    Certificates Received
                  </span>
                  <strong style={{ fontSize: "24px", color: "#d8b4fe" }}>{certificateRecords.length}</strong>
                </div>
                <div>
                  <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 800, textTransform: "uppercase", display: "block" }}>
                    Support Desk
                  </span>
                  <strong style={{ fontSize: "13.5px", color: "#ffffff" }}>ughambusiness@gmail.com</strong>
                </div>
              </div>
            </div>

            {/* Quick Summary Cards of Active Squads */}
            {activeRegistrations.length > 0 && (
              <div
                style={{
                  background: "#ffffff",
                  borderRadius: "20px",
                  border: "1.5px solid #e2e8f0",
                  padding: "24px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                  <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                    Active Enrolled Squads
                  </h3>
                  <button
                    type="button"
                    onClick={() => switchPortalTab("my-events")}
                    className="glacier-btn"
                    style={{
                      background: LOGO_GRADIENT,
                      border: "none",
                      color: "#ffffff",
                      padding: "8px 16px",
                      borderRadius: "8px",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Open Step-by-Step Process →
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
                  {activeRegistrations.map((reg) => (
                    <div
                      key={reg.id}
                      onClick={() => {
                        setSelectedEventId(reg.id);
                        switchPortalTab("my-events");
                      }}
                      className="glacier-card"
                      style={{
                        padding: "16px 18px",
                        borderRadius: "14px",
                        border: "1px solid #e2e8f0",
                        background: "#f8fafc",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                        <span style={{ fontSize: "12px", fontWeight: 800, color: "#7C3AED" }}>
                          {getEventDisplayTitle(reg.event_name, editions)}
                        </span>
                        <span style={{ fontSize: "11px", fontWeight: 700, color: "#C026D3" }}>₹{reg.amount_paid} Paid</span>
                      </div>
                      <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", marginBottom: "4px" }}>
                        Team {reg.team_name}
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#64748b" }}>
                        Current Status: <strong style={{ color: "#334155" }}>{reg.round_status || "Round 1 Active"}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Featured HackPick Flagship Spotlight + Student Calendar Overview */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
              {/* HackPick Highlight */}
              {(() => {
                const hpEd = editions.find((e) => e.slug === "hackpick" || e.series === "hackpick");
                return (
                  <div
                    style={{
                      background: "#ffffff",
                      borderRadius: "22px",
                      border: "1.5px solid #e2e8f0",
                      padding: "24px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "16px",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", marginBottom: "10px", flexWrap: "wrap" }}>
                        <span style={{ fontSize: "11px", fontWeight: 800, padding: "4px 10px", borderRadius: "999px", background: "#eff6ff", color: "#2563EB", textTransform: "uppercase" }}>
                          Featured Flagship Hackathon
                        </span>
                        <span style={{ fontSize: "11.5px", fontWeight: 800, color: "#7C3AED" }}>
                          ₹1,00,000 Prize Pool
                        </span>
                      </div>
                      <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px 0" }}>
                        {hpEd?.title || "HACKPICK Chennai Edition"}
                      </h3>
                      <p style={{ fontSize: "13.5px", color: "#475569", margin: "0 0 12px 0", lineHeight: 1.55 }}>
                        National-Level Industry Problem Solving Hackathon across 6 domains with Top 250 Finalists, dedicated Women&apos;s Only awards &amp; guaranteed project internships for 230 finalists.
                      </p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        {["6 Domains", "3 Rounds", "₹299 / Team", "Feb 27 Finale"].map((chip) => (
                          <span key={chip} style={{ fontSize: "11px", fontWeight: 700, padding: "4px 10px", borderRadius: "8px", background: "#f8fafc", border: "1px solid #e2e8f0", color: "#334155" }}>
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => switchPortalTab("my-events")}
                        className="glacier-btn"
                        style={{ padding: "10px 18px", borderRadius: "10px", border: "none", background: LOGO_GRADIENT, color: "#ffffff", fontSize: "12.5px", fontWeight: 800, cursor: "pointer" }}
                      >
                        Open Event Workspace →
                      </button>
                      <a
                        href="/api/resources/doc?type=guidebook&event=hackpick"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ padding: "10px 14px", borderRadius: "10px", border: "1.5px solid #cbd5e1", background: "#ffffff", color: "#0f172a", fontSize: "12.5px", fontWeight: 700, textDecoration: "none" }}
                      >
                        Guide Book ↗
                      </a>
                    </div>
                  </div>
                );
              })()}

              {/* Work & Event Calendar Preview */}
              <div
                style={{
                  background: "#ffffff",
                  borderRadius: "22px",
                  border: "1.5px solid #e2e8f0",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "14px",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                    <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, color: "#0f172a", margin: 0, display: "inline-flex", alignItems: "center", gap: "8px" }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.4">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                      </svg>
                      Event &amp; Work Calendar
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setEventSubTab("calendar");
                        switchPortalTab("my-events");
                      }}
                      style={{ fontSize: "12px", fontWeight: 800, color: "#7C3AED", background: "transparent", border: "none", cursor: "pointer" }}
                    >
                      Full Calendar →
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {(editions.find((e) => e.slug === "hackpick")?.metadata?.timeline || [
                      { activity: "Round 1 Start", schedule: "Jan 22, 2027" },
                      { activity: "Round 2 Start", schedule: "Feb 01, 2027" },
                      { activity: "Grand Finale", schedule: "Feb 27, 2027" },
                    ]).slice(0, 4).map((t) => (
                      <div key={t.activity} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 12px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                        <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#0f172a" }}>{t.activity}</span>
                        <span style={{ fontSize: "11.5px", fontWeight: 800, color: "#7C3AED" }}>{t.schedule}</span>
                      </div>
                    ))}
                    {workCalendar.slice(0, 2).map((w) => (
                      <div key={w.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 12px", borderRadius: "10px", background: "#faf5ff", border: "1px solid #e9d5ff" }}>
                        <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#581c87" }}>{w.title}</span>
                        <span style={{ fontSize: "11.5px", fontWeight: 800, color: "#9333EA" }}>{w.date}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* VIEW 2: MY ACTIVITIES (DROPDOWN + MY EVENTS / COMING SOON)     */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {activeTab === "my-events" && (() => {
          const selectedActivityMeta =
            ACTIVITY_DROPDOWN_OPTIONS.find((opt) => opt.value === activityMenu) || ACTIVITY_DROPDOWN_OPTIONS[0];
          return (
          <div className="step-animate-in" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <div
              style={{
                background: "#ffffff",
                borderRadius: "20px",
                border: "1.5px solid #e2e8f0",
                padding: "20px 24px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "16px",
              }}
            >
              <div>
                <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "0 0 4px 0" }}>
                  My Activities
                </h2>
                <p style={{ color: "#64748b", fontSize: "13.5px", margin: 0 }}>
                  {selectedActivityMeta.subtitle}
                </p>
              </div>
              <div style={{ minWidth: "240px", flex: "0 1 280px" }}>
                <label style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px", display: "block", marginBottom: "6px" }}>
                  Select Activity Category
                </label>
                <CustomSelect
                  compact
                  options={ACTIVITY_DROPDOWN_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                  value={activityMenu}
                  onChange={(v) => setActivityMenu(v as ActivityMenuOption)}
                />
              </div>
            </div>

            {activityMenu !== "my-events" ? (
              <div
                style={{
                  background: "linear-gradient(135deg, #ffffff 0%, #faf5ff 55%, #f5f3ff 100%)",
                  borderRadius: "24px",
                  border: "1.5px solid rgba(124, 58, 237, 0.22)",
                  padding: "clamp(42px, 6vw, 72px) 24px",
                  textAlign: "center",
                  boxShadow: "0 14px 38px rgba(124, 58, 237, 0.06)",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    padding: "5px 14px",
                    borderRadius: "999px",
                    background: LOGO_GRADIENT,
                    color: "#ffffff",
                    fontSize: "11px",
                    fontWeight: 800,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    marginBottom: "16px",
                  }}
                >
                  UPCOMING LEARNING &amp; CAREER MODULE
                </span>
                <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(26px, 4vw, 34px)", fontWeight: 900, color: "#0f172a", margin: "0 0 10px 0" }}>
                  {selectedActivityMeta.label} — Coming Soon
                </h3>
                <p style={{ fontSize: "15px", color: "#475569", maxWidth: "520px", margin: "0 auto 24px", lineHeight: 1.65 }}>
                  We are crafting an extraordinary experience for <strong>{selectedActivityMeta.label}</strong> inside your Ugham Student Workspace. Stay tuned as new tracks unlock alongside upcoming editions.
                </p>
                <div style={{ display: "inline-flex", gap: "10px", flexWrap: "wrap", justifyContent: "center" }}>
                  <button
                    type="button"
                    onClick={() => setActivityMenu("my-events")}
                    className="glacier-btn"
                    style={{
                      padding: "11px 22px",
                      borderRadius: "10px",
                      border: "none",
                      background: LOGO_GRADIENT,
                      color: "#ffffff",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Return to My Events →
                  </button>
                  <Link
                    href="/events-hub"
                    className="glacier-btn"
                    style={{
                      padding: "11px 20px",
                      borderRadius: "10px",
                      border: "1.5px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#0f172a",
                      fontSize: "13px",
                      textDecoration: "none",
                    }}
                  >
                    Explore Activities Hub
                  </Link>
                </div>
              </div>
            ) : (
              <>
            {activeRegistrations.length === 0 ? (
              <div
                style={{
                  background: "#ffffff",
                  borderRadius: "20px",
                  border: "1.5px dashed #cbd5e1",
                  padding: "60px 24px",
                  textAlign: "center",
                }}
              >
                <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "0 0 8px 0" }}>
                  No Active Events Found
                </h3>
                <p style={{ color: "#64748b", fontSize: "14px", maxWidth: "460px", margin: "0 auto 22px" }}>
                  Explore open flagship challenges to register a new squad, or request to join an existing team using their Team Code.
                </p>
                <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
                  <Link
                    href="/register"
                    className="btn-primary glacier-btn"
                    style={{ padding: "12px 26px", borderRadius: "10px", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px" }}
                  >
                    Register for Activities Hub →
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setStandaloneFeedback(null);
                      setStandaloneCode("");
                      setShowStandaloneJoinModal(true);
                    }}
                    style={{
                      padding: "12px 24px",
                      borderRadius: "10px",
                      border: "1.5px solid #7C3AED",
                      background: "#faf5ff",
                      color: "#6d28d9",
                      fontSize: "14px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Join a Team (Team Code)
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Current Event Selector Dropdown + Show/Close Control */}
                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: "18px",
                    border: "1.5px solid #e2e8f0",
                    padding: "16px 20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "14px",
                  }}
                >
                  <div style={{ flex: "1 1 280px", minWidth: 0 }}>
                    <label style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px", display: "block", marginBottom: "6px" }}>
                      Select Active Registered Event ({activeRegistrations.length})
                    </label>
                    <CustomSelect
                      options={activeRegistrations.map((reg) => ({
                        value: reg.id,
                        label: `${getEventDisplayTitle(reg.event_name, editions)} — Team ${reg.team_name} (${reg.round_status || "Round 1 Active"})`,
                      }))}
                      value={currentSelectedEvent?.id || ""}
                      onChange={(val) => {
                        setSelectedEventId(val);
                        setShowRoundsPanel(true);
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowRoundsPanel((prev) => !prev)}
                    className="glacier-btn"
                    style={{
                      padding: "11px 18px",
                      borderRadius: "10px",
                      border: "1.5px solid #cbd5e1",
                      background: showRoundsPanel ? "#f8fafc" : LOGO_GRADIENT,
                      color: showRoundsPanel ? "#0f172a" : "#ffffff",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      cursor: "pointer",
                      alignSelf: "flex-end",
                    }}
                  >
                    {showRoundsPanel ? "Hide Rounds Flow ▲" : "Open Rounds Flow ▾"}
                  </button>
                </div>

                {/* Single Selected Event Vertical Process Line (Closeable) */}
                {showRoundsPanel && currentSelectedEvent && (() => {
                  const reg = currentSelectedEvent;
                  const isShePitch = reg.event_name.includes("shepitch");
                  const isWomensTeam = reg.team_category === "Women's Only Team";
                  const evAccent = isShePitch ? "#C026D3" : isWomensTeam ? "#DB2777" : "#7C3AED";
                  const evGrad = isShePitch
                    ? "linear-gradient(135deg, #C026D3 0%, #7C3AED 100%)"
                    : isWomensTeam
                      ? "linear-gradient(135deg, #EC4899 0%, #7C3AED 100%)"
                      : LOGO_GRADIENT;
                  const evSoft = isShePitch || isWomensTeam ? "rgba(192, 38, 211, 0.08)" : "rgba(124, 58, 237, 0.08)";
                  const evBorder = isShePitch || isWomensTeam ? "rgba(192, 38, 211, 0.3)" : "rgba(124, 58, 237, 0.3)";
                  const matchedEd = editions.find((e) => e.slug === reg.event_name) || editions.find((e) => e.slug === "hackpick");
                  const eventTitle = getEventDisplayTitle(reg.event_name, editions);
                  const activeStepIdx = getActiveStepIndex(reg.round_status);
                  const subs = reg.round_submissions || {};
                  const teamCode = reg.team_code || `HP-${reg.id.slice(-6).toUpperCase()}`;
                  const checkinId = reg.checkin_id || `CHK-${reg.id.slice(-8).toUpperCase()}`;
                  const guideBookUrl = resolveDocUrl(matchedEd?.metadata?.guideBookUrl || `/api/resources/doc?type=guidebook&event=${reg.event_name}`);
                  const brochureUrl = resolveDocUrl(matchedEd?.metadata?.brochureUrl || `/api/resources/doc?type=brochure&event=${reg.event_name}`);
                  const r1SamplePpt = resolveDocUrl(matchedEd?.metadata?.round1SamplePptUrl || `/api/resources/doc?type=round1-ppt&event=${reg.event_name}`);
                  const r2SamplePpt = resolveDocUrl(matchedEd?.metadata?.round2SamplePptUrl || `/api/resources/doc?type=round2-ppt&event=${reg.event_name}`);
                  const r2VideoChecklist = matchedEd?.metadata?.round2VideoRequirements || [
                    "Team Introduction & Selected Problem Statement (0:00 – 0:45)",
                    "System Architecture & Tech Stack Design Walkthrough (0:45 – 2:00)",
                    "Live Prototype Demo & Workflows (2:00 – 3:30)",
                    "Real-World Scalability & Impact Summary (3:30 – 4:30)",
                    "Ensure Google Drive access is Open to View ('Anyone with the link can view')",
                  ];
                  const finaleGuideUrl = resolveDocUrl(matchedEd?.metadata?.finaleGuideUrl || `/api/resources/doc?type=finale-guide&event=${reg.event_name}`);
                  const finaleSamplePpt = resolveDocUrl(matchedEd?.metadata?.finaleSamplePptUrl || `/api/resources/doc?type=finale-ppt&event=${reg.event_name}`);

                  const steps = isShePitch
                    ? [
                        {
                          roundNum: 1,
                          stepNum: "01",
                          title: "ROUND 1 – IDEA / BUSINESS CONCEPT (SAMPLE PPT & DRIVE LINK)",
                          desc: "Select domain & problem statement, prepare using the Official Sample PPT, and submit your Google Drive link (Note: Drive link must be open to view).",
                          certNote: "AUTOMATIC PARTICIPATION CERTIFICATE FOR NOT SELECTED TO ROUND 2",
                          samplePptUrl: r1SamplePpt,
                          sampleVideoUrl: "",
                          videoChecklist: [] as string[],
                          finaleGuideUrl: "",
                          canSubmit: true,
                          submitLabel: subs.round1?.pptLink ? "Update Round 1 Links →" : "Select Domain & Submit Round 1 →",
                          existingLinks: subs.round1
                            ? [
                                subs.round1.problemStatement ? { label: `Problem: ${subs.round1.problemStatement}`, url: "" } : null,
                                subs.round1.pptLink ? { label: "Google Drive PPT (Public Link)", url: subs.round1.pptLink } : null,
                                subs.round1.videoLink ? { label: "Video Pitch Link", url: subs.round1.videoLink } : null,
                              ].filter((x): x is { label: string; url: string } => Boolean(x))
                            : [],
                        },
                        {
                          roundNum: 2,
                          stepNum: "02",
                          title: "ROUND 2 – CONCEPT PROTOTYPE PPT & VIDEO PRESENTATION (DRIVE LINKS)",
                          desc: "Follow the sample video blueprint below and upload both your Prototype Design PPT and Video Presentation Google Drive links (Open to View).",
                          certNote: "APPRECIATION CERTIFICATE FOR NOT MOVED NEXT",
                          samplePptUrl: r2SamplePpt,
                          sampleVideoUrl: "",
                          videoChecklist: r2VideoChecklist,
                          finaleGuideUrl: "",
                          canSubmit: true,
                          submitLabel: subs.round2?.prototypeLink ? "Update Round 2 Links →" : "Submit Round 2 Video & PPT →",
                          existingLinks: subs.round2
                            ? [
                                subs.round2.prototypeLink ? { label: "Drive Prototype / PPT Link", url: subs.round2.prototypeLink } : null,
                                subs.round2.videoLink ? { label: "Drive Video Presentation", url: subs.round2.videoLink } : null,
                              ].filter((x): x is { label: string; url: string } => Boolean(x))
                            : [],
                        },
                        {
                          roundNum: 3,
                          stepNum: "03",
                          title: "OFFLINE GRAND FINALE — PREPARATION GUIDE & PITCH DECK",
                          desc: "Review the official Grand Finale Preparation Guide & Sample Finale PPT deck, then check in with your Scan ID on Finale Day.",
                          certNote: "FINAL STAGE: GRANTS, INCUBATION & INTERNSHIPS",
                          samplePptUrl: finaleSamplePpt,
                          sampleVideoUrl: "",
                          videoChecklist: [] as string[],
                          finaleGuideUrl,
                          canSubmit: true,
                          submitLabel: subs.round3?.deckLink ? "Update Finale Deck →" : "Upload Finale Deck →",
                          existingLinks: subs.round3?.deckLink
                            ? [{ label: "Finale Presentation Deck", url: subs.round3.deckLink }]
                            : [],
                        },
                      ]
                    : [
                        {
                          roundNum: 1,
                          stepNum: "01",
                          title: "ROUND 1 – DOMAIN, PROBLEM STATEMENT & DRIVE PPT SUBMISSION",
                          desc: "Select your domain and industry problem statement, download the official Sample PPT, and submit your Google Drive PPT link (Note: Drive link should be open to view).",
                          certNote: "ONLINE PPT SUBMISSION • OFFICIAL TEMPLATE REQUIRED",
                          samplePptUrl: r1SamplePpt,
                          sampleVideoUrl: "",
                          videoChecklist: [] as string[],
                          finaleGuideUrl: "",
                          canSubmit: true,
                          submitLabel: subs.round1?.pptLink ? "Update Round 1 Submission →" : "Choose Problem & Submit PPT →",
                          existingLinks: [
                            subs.round1?.domain ? { label: `Domain: ${subs.round1.domain}`, url: "" } : null,
                            subs.round1?.problemStatement || reg.problem_statement
                              ? { label: `Problem: ${subs.round1?.problemStatement || reg.problem_statement}`, url: "" }
                              : null,
                            subs.round1?.pptLink ? { label: "Google Drive PPT (Open to View)", url: subs.round1.pptLink } : null,
                            subs.round1?.videoLink ? { label: "Optional Video Overview", url: subs.round1.videoLink } : null,
                          ].filter((x): x is { label: string; url: string } => Boolean(x)),
                        },
                        {
                          roundNum: 2,
                          stepNum: "02",
                          title: "ROUND 2 – PROTOTYPE PPT & VIDEO PRESENTATION (GOOGLE DRIVE LINKS)",
                          desc: "Watch the Sample Video & cover all listed requirements. Upload both your Video Presentation Drive Link and Prototype PPT Drive Link (Note: Both Drive links should be open to view).",
                          certNote: "TOP 250 TEAMS ADVANCE TO OFFLINE GRAND FINALE",
                          samplePptUrl: r2SamplePpt,
                          sampleVideoUrl: "",
                          videoChecklist: r2VideoChecklist,
                          finaleGuideUrl: "",
                          canSubmit: true,
                          submitLabel: subs.round2?.prototypeLink ? "Update Round 2 Submission →" : "Submit Video & Prototype PPT →",
                          existingLinks: subs.round2
                            ? [
                                subs.round2.prototypeLink ? { label: "Drive Prototype PPT Link", url: subs.round2.prototypeLink } : null,
                                subs.round2.videoLink ? { label: "Drive Video Presentation Link", url: subs.round2.videoLink } : null,
                              ].filter((x): x is { label: string; url: string } => Boolean(x))
                            : [],
                        },
                        {
                          roundNum: 3,
                          stepNum: "03",
                          title: "ROUND 3 – OFFLINE GRAND FINALE (GUIDE & PREPARATION SAMPLE PPT)",
                          desc: "Prepare your live working prototype demonstration using the Grand Finale Guide & Sample Preparation PPT. Check-in with your Scan ID at the venue to receive your Jury, Room & Table assignment.",
                          certNote: "FEB 27, 2027 • TOP 3 WINNERS + WOMEN'S ONLY + TOP 15 + TOP 230 INTERNSHIPS",
                          samplePptUrl: finaleSamplePpt,
                          sampleVideoUrl: "",
                          videoChecklist: [] as string[],
                          finaleGuideUrl,
                          canSubmit: true,
                          submitLabel: subs.round3?.deckLink ? "Update Grand Finale Deck →" : "Submit Grand Finale Deck →",
                          existingLinks: subs.round3?.deckLink
                            ? [{ label: "Grand Finale Deck", url: subs.round3.deckLink }]
                            : [],
                        },
                      ];

                  return (
                    <div
                      key={reg.id}
                      className="portal-activities-card"
                      style={{
                        background: "#ffffff",
                        borderRadius: "24px",
                        border: "1.5px solid #e2e8f0",
                        boxShadow: "0 8px 30px rgba(15, 23, 42, 0.04)",
                        padding: "clamp(18px, 4vw, 32px)",
                        width: "100%",
                        boxSizing: "border-box",
                      }}
                    >
                      {/* Event Summary Header */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          flexWrap: "wrap",
                          gap: "16px",
                          paddingBottom: "20px",
                          marginBottom: "20px",
                          borderBottom: "1.5px solid #f1f5f9",
                        }}
                      >
                        <div style={{ flex: "1 1 320px", minWidth: 0 }}>
                          {(() => {
                            const brandHead = isShePitch ? "ShePitch" : "HackPick";
                            const edSub = eventTitle.replace(new RegExp(`^${brandHead}\\s*`, "i"), "").trim() || (isShePitch ? "Chennai Edition 2" : "Chennai Edition");
                            return (
                              <>
                                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "4px" }}>
                                  <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(26px, 4vw, 34px)", fontWeight: 900, color: "#0f172a", margin: 0, lineHeight: 1.1 }}>
                                    {brandHead}
                                  </h3>
                                  <span
                                    style={{
                                      fontSize: "11px",
                                      fontWeight: 800,
                                      padding: "4px 11px",
                                      borderRadius: "8px",
                                      background: "#f1f5f9",
                                      color: "#334155",
                                    }}
                                  >
                                    {reg.track || reg.domain}
                                  </span>
                                  {reg.team_category && (
                                    <span
                                      style={{
                                        fontSize: "11px",
                                        fontWeight: 800,
                                        padding: "4px 12px",
                                        borderRadius: "999px",
                                        background: isWomensTeam ? "#fdf2f8" : "#eff6ff",
                                        color: isWomensTeam ? "#db2777" : "#2563EB",
                                        border: `1px solid ${isWomensTeam ? "#fbcfe8" : "#bfdbfe"}`,
                                      }}
                                    >
                                      {reg.team_category}
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: "15.5px", fontWeight: 800, color: evAccent, marginBottom: "14px" }}>
                                  {edSub}
                                </div>
                              </>
                            );
                          })()}

                          {/* Big Premium Spaced Squad / Team ID / Team Code Cards */}
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "12px", marginBottom: "14px" }}>
                            <div style={{ padding: "12px 15px", borderRadius: "12px", background: "#f8fafc", border: "1.5px solid #e2e8f0" }}>
                              <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "3px" }}>
                                Squad Name
                              </span>
                              <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "16.5px", fontWeight: 900, color: "#0f172a" }}>
                                {reg.team_name}
                              </strong>
                            </div>
                            <div style={{ padding: "12px 15px", borderRadius: "12px", background: "#f8fafc", border: "1.5px solid #e2e8f0" }}>
                              <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "3px" }}>
                                Team ID
                              </span>
                              <code style={{ fontSize: "15.5px", fontWeight: 900, color: evAccent }}>
                                {reg.id}
                              </code>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(teamCode);
                                setCopiedCode(true);
                                setTimeout(() => setCopiedCode(false), 1800);
                              }}
                              style={{
                                padding: "12px 15px",
                                borderRadius: "12px",
                                background: evSoft,
                                border: `1.5px solid ${evBorder}`,
                                color: evAccent,
                                textAlign: "left",
                                cursor: "pointer",
                              }}
                            >
                              <span style={{ fontSize: "10.5px", fontWeight: 800, opacity: 0.85, textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "3px" }}>
                                {copiedCode ? "Copied to Clipboard!" : "Team Code (Click to Copy)"}
                              </span>
                              <strong style={{ fontSize: "15.5px", fontWeight: 900 }}>
                                {teamCode}
                              </strong>
                            </button>
                          </div>

                          {/* Big Professional Round Status Banner */}
                          <div
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "10px",
                              padding: "10px 18px",
                              borderRadius: "12px",
                              background: evGrad,
                              color: "#ffffff",
                              fontSize: "14px",
                              fontWeight: 800,
                              letterSpacing: "0.02em",
                              boxShadow: "0 6px 18px rgba(124, 58, 237, 0.22)",
                            }}
                          >
                            <span style={{ fontSize: "11px", textTransform: "uppercase", opacity: 0.88, letterSpacing: "0.06em" }}>
                              Current Status:
                            </span>
                            <span>{reg.round_status || "Round 1 (PPT & Video Submission)"}</span>
                          </div>
                        </div>

                        <div style={{ flex: "1 1 360px", maxWidth: "500px", display: "flex", flexDirection: "column", gap: "12px" }}>
                          <div className="portal-uniform-row">
                            {(() => {
                              const groupLink =
                                matchedEd?.whatsappLink ||
                                (isShePitch
                                  ? "https://chat.whatsapp.com/invite/ugham-shepitch-chennai"
                                  : "https://chat.whatsapp.com/invite/ugham-hackpick-2026");
                              return (
                                <a
                                  href={groupLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="portal-uniform-btn"
                                  style={{
                                    background: LOGO_GRADIENT,
                                    border: "none",
                                    color: "#ffffff",
                                  }}
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.4">
                                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                                  </svg>
                                  <span>WhatsApp Group</span>
                                </a>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() => {
                                setShowJoinTeamForm((prev) => !prev);
                                void fetch(`/api/portal/team-invite?email=${encodeURIComponent(user.email)}&teamCode=${encodeURIComponent(teamCode)}`)
                                  .then((r) => r.json())
                                  .then((d) => {
                                    if (d?.success && Array.isArray(d.invites)) setTeamInvites(d.invites);
                                  })
                                  .catch(() => {});
                              }}
                              className="portal-uniform-btn"
                              style={{
                                background: showJoinTeamForm ? "#7C3AED" : "#ffffff",
                                border: "1.5px solid #cbd5e1",
                                color: showJoinTeamForm ? "#ffffff" : "#0f172a",
                              }}
                            >
                              Invite Member
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowRoundsPanel(false)}
                              aria-label="Close Event Rounds Box"
                              className="portal-uniform-btn"
                              style={{
                                background: "#f1f5f9",
                                border: "1px solid #cbd5e1",
                                color: "#475569",
                              }}
                            >
                              × Close View
                            </button>
                          </div>

                          {/* Official Handbook, Brochure & Live Stage — 2x2 Grid filling Right Side */}
                          <div
                            style={{
                              padding: "14px 16px",
                              borderRadius: "14px",
                              background: "#f8fafc",
                              border: "1px solid #e2e8f0",
                              display: "flex",
                              flexDirection: "column",
                              gap: "10px",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" }}>
                              <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                                Official Handbook, Brochure &amp; Live Stage
                              </span>
                              <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED" }}>
                                {reg.round_status || "Round 1 Active"}
                              </span>
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "8px" }}>
                              <a
                                href={guideBookUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="portal-uniform-btn"
                                style={{ background: "#ffffff", border: "1.5px solid #cbd5e1", color: "#0f172a", fontSize: "12.5px" }}
                              >
                                View Guide Book
                              </a>
                              <a
                                href={`${guideBookUrl}${guideBookUrl.includes("?") ? "&" : "?"}download=1`}
                                className="portal-uniform-btn"
                                style={{ background: "#faf5ff", border: "1.5px solid #e9d5ff", color: "#7C3AED", fontSize: "12.5px" }}
                              >
                                Download Guide ↓
                              </a>
                              <a
                                href={brochureUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="portal-uniform-btn"
                                style={{ background: "#ffffff", border: "1.5px solid #cbd5e1", color: "#0f172a", fontSize: "12.5px" }}
                              >
                                View Brochure
                              </a>
                              <a
                                href={`${brochureUrl}${brochureUrl.includes("?") ? "&" : "?"}download=1`}
                                className="portal-uniform-btn"
                                style={{ background: "#faf5ff", border: "1.5px solid #e9d5ff", color: "#7C3AED", fontSize: "12.5px" }}
                              >
                                Download Brochure ↓
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Centered Blurred Add Member / Team Invite / Join Modal */}
                      {showJoinTeamForm && (() => {
                        const maxTeamSize = matchedEd?.teamSizeMax || (isShePitch ? 4 : 3);
                        const filledCount = reg.members?.length || 1;
                        const openSlots = Math.max(0, maxTeamSize - filledCount);
                        const pendingInvites = teamInvites.filter((inv) => inv.status === "pending");

                        return typeof document !== "undefined" ? createPortal(
                          <div
                            onClick={(e) => {
                              if (e.target === e.currentTarget) setShowJoinTeamForm(false);
                            }}
                            style={{
                              position: "fixed",
                              inset: 0,
                              background: "rgba(15, 23, 42, 0.65)",
                              backdropFilter: "blur(10px)",
                              WebkitBackdropFilter: "blur(10px)",
                              zIndex: 100000,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "16px",
                              overflowY: "auto",
                            }}
                          >
                            <div
                              className="modal-animate-in"
                              style={{
                                width: "100%",
                                maxWidth: "700px",
                                maxHeight: "90vh",
                                overflowY: "auto",
                                background: "#ffffff",
                                borderRadius: "24px",
                                border: "1.5px solid #e2e8f0",
                                boxShadow: "0 28px 70px rgba(15, 23, 42, 0.28)",
                                padding: "clamp(20px, 4vw, 28px)",
                                display: "flex",
                                flexDirection: "column",
                                gap: "18px",
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                                <div>
                                  <span style={{ fontSize: "10.5px", fontWeight: 800, color: evAccent, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                                    Team Management • Code: {teamCode}
                                  </span>
                                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "4px 0 2px 0" }}>
                                    {reg.team_name} Roster ({filledCount}/{maxTeamSize})
                                  </h4>
                                  <div style={{ fontSize: "12.5px", color: "#64748b" }}>
                                    {openSlots} Open {openSlots === 1 ? "Seat" : "Seats"} Remaining
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setShowJoinTeamForm(false)}
                                  style={{
                                    height: "36px",
                                    padding: "0 14px",
                                    borderRadius: "10px",
                                    border: "1.5px solid #cbd5e1",
                                    background: "#f8fafc",
                                    color: "#0f172a",
                                    fontSize: "12.5px",
                                    fontWeight: 800,
                                    cursor: "pointer",
                                  }}
                                >
                                  ✕ Close
                                </button>
                              </div>

                              {/* Big Premium Existing Team Members */}
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" }}>
                                {(reg.members || []).map((m, idx) => (
                                  <div key={idx} style={{ padding: "14px 16px", borderRadius: "14px", background: evSoft, border: `1.5px solid ${evBorder}` }}>
                                    <span style={{ fontSize: "10.5px", fontWeight: 800, color: evAccent, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                                      {m.role || "Member"}
                                    </span>
                                    <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "16.5px", fontWeight: 900, color: "#0f172a", marginTop: "3px" }}>
                                      {m.name}
                                    </div>
                                    <div style={{ fontSize: "12.5px", color: "#475569", marginTop: "2px", wordBreak: "break-word" }}>
                                      {m.email}
                                    </div>
                                    {m.phone && (
                                      <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                                        {m.phone}
                                      </div>
                                    )}
                                  </div>
                                ))}
                                {Array.from({ length: openSlots }).map((_, oIdx) => (
                                  <div
                                    key={`open-${oIdx}`}
                                    style={{
                                      padding: "14px 16px",
                                      borderRadius: "14px",
                                      background: "#f8fafc",
                                      border: "1.5px dashed #cbd5e1",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      fontSize: "13px",
                                      fontWeight: 700,
                                      color: "#64748b",
                                    }}
                                  >
                                    Open Seat ({filledCount + oIdx + 1}/{maxTeamSize})
                                  </div>
                                ))}
                              </div>

                              {/* 3 Menu Tabs: Invite Member | Join Team | Invitations to Accept */}
                              <MobileMenuDropdown
                                label="Choose Team Action"
                                options={[
                                  { id: "invite", label: "Invite Member" },
                                  { id: "join", label: "Join Team" },
                                  { id: "invitations", label: "Invitations to Accept", badge: pendingInvites.length },
                                ]}
                                value={teamInviteMode}
                                onChange={(val) => {
                                  const next = val as "invite" | "join" | "invitations";
                                  setTeamInviteMode(next);
                                  if (next === "invite") setJoinCodeInput(teamCode);
                                  if (next === "join" && joinCodeInput === teamCode) setJoinCodeInput("");
                                }}
                              />
                              <div className="ugham-desktop-menu-tabs" style={{ gap: "8px", borderBottom: "1.5px solid #f1f5f9", paddingBottom: "12px" }}>
                                {([
                                  { id: "invite" as const, label: "Invite Member" },
                                  { id: "join" as const, label: "Join Team" },
                                  { id: "invitations" as const, label: `Invitations to Accept (${pendingInvites.length})` },
                                ]).map((tab) => {
                                  const active = teamInviteMode === tab.id;
                                  return (
                                    <button
                                      key={tab.id}
                                      type="button"
                                      onClick={() => {
                                        setTeamInviteMode(tab.id);
                                        if (tab.id === "invite") setJoinCodeInput(teamCode);
                                        if (tab.id === "join" && joinCodeInput === teamCode) setJoinCodeInput("");
                                      }}
                                      style={{
                                        height: "40px",
                                        padding: "0 16px",
                                        borderRadius: "10px",
                                        border: active ? "none" : "1.5px solid #e2e8f0",
                                        background: active ? evGrad : "#ffffff",
                                        color: active ? "#ffffff" : "#334155",
                                        fontSize: "13px",
                                        fontWeight: 800,
                                        cursor: "pointer",
                                      }}
                                    >
                                      {tab.label}
                                    </button>
                                  );
                                })}
                              </div>

                              {(teamInviteMode === "invite" || teamInviteMode === "join") && (
                                <form onSubmit={handleJoinTeamByCode} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
                                    <input
                                      type="text"
                                      required
                                      placeholder={teamInviteMode === "invite" ? `Your Code (${teamCode})` : "Enter Target Team Code (e.g. HP-...)"}
                                      value={joinCodeInput}
                                      onChange={(e) => setJoinCodeInput(e.target.value)}
                                      className="admin-studio-input"
                                    />
                                    {teamInviteMode === "invite" && (
                                      <>
                                        <input
                                          type="text"
                                          required
                                          placeholder="Invitee Full Name *"
                                          value={joinMemberName}
                                          onChange={(e) => setJoinMemberName(e.target.value)}
                                          className="admin-studio-input"
                                        />
                                        <input
                                          type="email"
                                          required
                                          placeholder="Invitee Email *"
                                          value={joinMemberEmail}
                                          onChange={(e) => setJoinMemberEmail(e.target.value)}
                                          className="admin-studio-input"
                                        />
                                      </>
                                    )}
                                    <input
                                      type="tel"
                                      placeholder="Phone (optional)"
                                      value={joinMemberPhone}
                                      onChange={(e) => setJoinMemberPhone(e.target.value)}
                                      className="admin-studio-input"
                                    />
                                  </div>

                                  {joinTeamFeedback && (
                                    <div style={{ fontSize: "13px", fontWeight: 700, color: joinTeamFeedback.ok ? "#059669" : "#dc2626" }}>
                                      {joinTeamFeedback.msg}
                                    </div>
                                  )}

                                  <button
                                    type="submit"
                                    disabled={joiningTeam || (teamInviteMode === "invite" && openSlots === 0)}
                                    style={{
                                      height: "44px",
                                      padding: "0 22px",
                                      borderRadius: "11px",
                                      border: "none",
                                      background: evGrad,
                                      color: "#ffffff",
                                      fontSize: "13.5px",
                                      fontWeight: 800,
                                      cursor: "pointer",
                                      alignSelf: "flex-start",
                                    }}
                                  >
                                    {joiningTeam
                                      ? "Sending..."
                                      : teamInviteMode === "invite"
                                        ? "Send Team Invite →"
                                        : "Send Join Request →"}
                                  </button>
                                </form>
                              )}

                              {teamInviteMode === "invitations" && (
                                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                  {pendingInvites.length === 0 ? (
                                    <div style={{ padding: "24px", borderRadius: "12px", background: "#f8fafc", border: "1.5px dashed #cbd5e1", textAlign: "center", fontSize: "13px", color: "#64748b" }}>
                                      No pending team invitations or join requests right now.
                                    </div>
                                  ) : (
                                    pendingInvites.map((inv) => {
                                      const canAccept = inv.targetEmail.toLowerCase() === user.email.toLowerCase();
                                      return (
                                        <div key={inv.id} style={{ padding: "14px 16px", borderRadius: "12px", background: "#f8fafc", border: "1.5px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                                          <div style={{ fontSize: "13px", color: "#0f172a" }}>
                                            {inv.kind === "invite" ? (
                                              <span><strong>{inv.fromName}</strong> invited <strong>{inv.targetEmail}</strong> to <strong>{inv.teamName}</strong> ({inv.teamCode})</span>
                                            ) : (
                                              <span><strong>{inv.fromName}</strong> ({inv.fromEmail}) requested to join <strong>{inv.teamName}</strong></span>
                                            )}
                                          </div>
                                          {canAccept ? (
                                            <div style={{ display: "flex", gap: "8px" }}>
                                              <button
                                                type="button"
                                                disabled={respondingInviteId === inv.id}
                                                onClick={() => handleRespondInvite(inv.id, "accept")}
                                                style={{ padding: "7px 14px", borderRadius: "8px", border: "none", background: evGrad, color: "#ffffff", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                                              >
                                                Accept
                                              </button>
                                              <button
                                                type="button"
                                                disabled={respondingInviteId === inv.id}
                                                onClick={() => handleRespondInvite(inv.id, "decline")}
                                                style={{ padding: "7px 14px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#ffffff", color: "#475569", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                                              >
                                                Decline
                                              </button>
                                            </div>
                                          ) : (
                                            <span style={{ fontSize: "11.5px", fontWeight: 800, color: evAccent }}>Pending Acceptance</span>
                                          )}
                                        </div>
                                      );
                                    })
                                  )}
                                </div>
                              )}
                            </div>
                          </div>,
                          document.body
                        ) : null;
                      })()}

                      {/* Mobile Dropdown for Sub-Tabs + Desktop Uniform Grid Row (Check-In ONLY for Grand Finale) */}
                      {(() => {
                        const isGrandFinale = /round\s*3|finale|winner/i.test(reg.round_status || "");
                        const subTabList = isGrandFinale
                          ? ([
                              { id: "rounds" as const, label: "Rounds & Submissions" },
                              { id: "results" as const, label: "Round Results" },
                              { id: "checkin" as const, label: "Check-In & Schedule" },
                              { id: "calendar" as const, label: "Schedule Calendar" },
                            ])
                          : ([
                              { id: "rounds" as const, label: "Rounds & Submissions" },
                              { id: "results" as const, label: "Round Results" },
                              { id: "calendar" as const, label: "Schedule Calendar" },
                            ]);
                        const effectiveSubTab = !isGrandFinale && eventSubTab === "checkin" ? "rounds" : eventSubTab;

                        return (
                          <>
                            <MobileMenuDropdown
                              label="Event Workspace Menu"
                              options={subTabList}
                              value={effectiveSubTab}
                              onChange={(val) => {
                                const next = val as "rounds" | "results" | "checkin" | "calendar";
                                setEventSubTab(next);
                                if (next === "results") void loadRoundResults(reg.event_name);
                              }}
                            />
                            <div className="portal-uniform-row ugham-desktop-menu-tabs" style={{ marginBottom: "22px" }}>
                              {subTabList.map((tabItem) => {
                                const active = effectiveSubTab === tabItem.id;
                                return (
                                  <button
                                    key={tabItem.id}
                                    type="button"
                                    className="portal-uniform-btn"
                                    onClick={() => {
                                      setEventSubTab(tabItem.id);
                                      if (tabItem.id === "results") void loadRoundResults(reg.event_name);
                                    }}
                                    style={{
                                      border: active ? "none" : "1.5px solid #e2e8f0",
                                      background: active ? LOGO_GRADIENT : "#ffffff",
                                      color: active ? "#ffffff" : "#475569",
                                    }}
                                  >
                                    {tabItem.label}
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        );
                      })()}

                      {/* Two-Column Ergonomic Layout ONLY inside Rounds & Submissions */}
                      <div className={eventSubTab === "rounds" ? "portal-two-col" : undefined}>
                        <div style={{ minWidth: 0 }}>

                      {/* SUB-VIEW A: ROUNDS & SUBMISSIONS */}
                      {eventSubTab === "rounds" && (() => {
                        const isEliminated = (reg.round_status || "").toLowerCase().includes("not selected");
                        const visibleSteps = steps.slice(0, Math.min(steps.length, activeStepIdx + 1));
                        return (
                          <>
                            <div style={{ position: "relative", paddingLeft: "12px" }}>
                              {visibleSteps.map((step, sIdx) => {
                                const isCompleted = sIdx < activeStepIdx;
                                const isCurrent = sIdx === activeStepIdx;
                                const isLast = sIdx === visibleSteps.length - 1;

                          return (
                            <div
                              key={step.stepNum}
                              className="step-animate-in"
                              style={{
                                animationDelay: `${sIdx * 110}ms`,
                                position: "relative",
                                paddingLeft: "44px",
                                paddingBottom: isLast ? "4px" : "30px",
                              }}
                            >
                              {/* Vertical Connecting Line */}
                              {!isLast && (
                                <div
                                  style={{
                                    position: "absolute",
                                    left: "15px",
                                    top: "36px",
                                    bottom: "0",
                                    width: "2px",
                                    background: isCompleted
                                      ? evAccent
                                      : isCurrent
                                      ? `linear-gradient(180deg, ${evAccent} 0%, #cbd5e1 100%)`
                                      : "#e2e8f0",
                                  }}
                                />
                              )}

                              {/* Step Node Circle */}
                              <div
                                className={isCurrent ? "step-active-node" : ""}
                                style={{
                                  position: "absolute",
                                  left: "-3px",
                                  top: "2px",
                                  width: "38px",
                                  height: "38px",
                                  borderRadius: "50%",
                                  background: isCompleted || isCurrent ? evGrad : "#ffffff",
                                  border: isCompleted || isCurrent ? `2.5px solid ${evAccent}` : "2px solid #cbd5e1",
                                  color: isCompleted || isCurrent ? "#ffffff" : "#64748b",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: "14px",
                                  fontWeight: 900,
                                  zIndex: 2,
                                }}
                              >
                                {isCompleted ? (
                                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                ) : (
                                  step.stepNum
                                )}
                              </div>

                              {/* Step Card Body */}
                              <div
                                style={{
                                  padding: "20px 22px",
                                  borderRadius: "16px",
                                  border: isCurrent
                                    ? `1.5px solid ${evAccent}`
                                    : isCompleted
                                    ? `1.5px solid ${evBorder}`
                                    : "1px solid #e2e8f0",
                                  background: isCurrent || isCompleted ? evSoft : "#f8fafc",
                                }}
                              >
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "12px" }}>
                                  <span
                                    style={{
                                      fontSize: "13.5px",
                                      fontWeight: 900,
                                      padding: "7px 16px",
                                      borderRadius: "10px",
                                      letterSpacing: "0.04em",
                                      background: isCompleted
                                        ? evSoft
                                        : isCurrent
                                        ? evGrad
                                        : "#e2e8f0",
                                      color: isCompleted
                                        ? evAccent
                                        : isCurrent
                                        ? "#ffffff"
                                        : "#475569",
                                      border: isCompleted ? `1.5px solid ${evBorder}` : "none",
                                    }}
                                  >
                                    {isCompleted
                                      ? `ROUND ${step.stepNum} • CLEARED`
                                      : isCurrent
                                      ? `ROUND ${step.stepNum} • CURRENTLY ACTIVE`
                                      : `ROUND ${step.stepNum} • UPCOMING`}
                                  </span>
                                  {!isCompleted && (
                                    <RoundCountdown
                                      compact
                                      accentColor={evAccent}
                                      label={
                                        step.roundNum === 1
                                          ? "R1 Submission Ends"
                                          : step.roundNum === 2
                                            ? "R2 Video & PPT Ends"
                                            : "Grand Finale Starts"
                                      }
                                      targetIso={
                                        step.roundNum === 1
                                          ? "2027-01-25T23:59:59+05:30"
                                          : step.roundNum === 2
                                            ? "2027-02-10T23:59:59+05:30"
                                            : "2027-02-27T09:00:00+05:30"
                                      }
                                    />
                                  )}
                                </div>

                                <h4 style={{ fontSize: "15.5px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px 0", lineHeight: 1.4 }}>
                                  {step.title}
                                </h4>
                                <p style={{ fontSize: "13.5px", color: "#475569", margin: "0 0 12px 0", lineHeight: 1.5 }}>
                                  {step.desc}
                                </p>

                                {/* Round 2 Video Requirements Checklist */}
                                {step.videoChecklist.length > 0 && (
                                  <div style={{ padding: "12px 14px", borderRadius: "12px", background: "#ffffff", border: "1px solid #e2e8f0", marginBottom: "12px" }}>
                                    <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                                      Required Things Inside Your Video Presentation:
                                    </span>
                                    <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: "#334155", lineHeight: 1.6 }}>
                                      {step.videoChecklist.map((reqItem) => (
                                        <li key={reqItem}>{reqItem}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}

                                <div
                                  style={{
                                    display: "inline-block",
                                    padding: "6px 12px",
                                    borderRadius: "8px",
                                    background: "#ffffff",
                                    border: "1px solid #e2e8f0",
                                    fontSize: "11.5px",
                                    fontWeight: 800,
                                    color: "#334155",
                                    marginBottom: "12px",
                                  }}
                                >
                                  {step.certNote}
                                </div>

                                {step.roundNum === 3 && (
                                  <div
                                    style={{
                                      padding: "18px 20px",
                                      borderRadius: "16px",
                                      background: "linear-gradient(135deg, #1e1b4b 0%, #581c87 60%, #701a75 100%)",
                                      color: "#ffffff",
                                      marginBottom: "14px",
                                      display: "flex",
                                      flexDirection: "column",
                                      gap: "6px",
                                    }}
                                  >
                                    <div style={{ fontSize: "12px", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "#f0abfc" }}>
                                      Offline Grand Finale
                                    </div>
                                    <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(22px, 3vw, 28px)", fontWeight: 900, lineHeight: 1.15 }}>
                                      Selected for Grand Finale
                                    </div>
                                    <div style={{ fontSize: "16px", fontWeight: 800, color: "#e9d5ff", marginTop: "2px" }}>
                                      Venue: {matchedEd?.metadata?.venue || "To be announced to selected teams"}
                                    </div>
                                  </div>
                                )}

                                {/* Already Submitted Round Links */}
                                {step.existingLinks.length > 0 && (
                                  <div
                                    style={{
                                      padding: "10px 14px",
                                      borderRadius: "10px",
                                      background: "#ffffff",
                                      border: "1px solid #cbd5e1",
                                      marginBottom: "12px",
                                      display: "flex",
                                      flexWrap: "wrap",
                                      gap: "12px",
                                    }}
                                  >
                                    {step.existingLinks.map((lnk, lIdx) =>
                                      lnk.url ? (
                                        <a
                                          key={lIdx}
                                          href={lnk.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          style={{ fontSize: "12px", fontWeight: 700, color: evAccent, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "5px" }}
                                        >
                                          <span>✓ {lnk.label}</span>
                                          <span style={{ color: "#64748b", fontWeight: 500 }}>↗</span>
                                        </a>
                                      ) : (
                                        <span key={lIdx} style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a" }}>
                                          ✓ {lnk.label}
                                        </span>
                                      )
                                    )}
                                  </div>
                                )}

                                <div className="portal-uniform-row" style={{ marginTop: "6px" }}>
                                  {step.samplePptUrl && (
                                    <a
                                      href={step.samplePptUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="portal-uniform-btn"
                                      style={{
                                        background: "#ffffff",
                                        border: "1.5px solid #cbd5e1",
                                        color: "#0f172a",
                                      }}
                                    >
                                      <span>{step.roundNum === 3 ? "Finale Sample PPT" : "Sample PPT Format"}</span>
                                    </a>
                                  )}
                                  {step.finaleGuideUrl && (
                                    <a
                                      href={step.finaleGuideUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="portal-uniform-btn"
                                      style={{
                                        background: "#faf5ff",
                                        border: "1.5px solid #e9d5ff",
                                        color: "#7C3AED",
                                      }}
                                    >
                                      Grand Finale Guide ↗
                                    </a>
                                  )}
                                  {step.roundNum === 3 ? (
                                    <button
                                      type="button"
                                      onClick={() => setEventSubTab("checkin")}
                                      className="portal-uniform-btn"
                                      style={{
                                        background: LOGO_GRADIENT,
                                        border: "none",
                                        color: "#ffffff",
                                      }}
                                    >
                                      See Jury Details →
                                    </button>
                                  ) : (
                                    step.canSubmit && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenSubmissionModal(reg, step.roundNum, `${eventTitle} - ROUND ${step.stepNum}`)}
                                        className="portal-uniform-btn"
                                        style={{
                                          background: LOGO_GRADIENT,
                                          border: "none",
                                          color: "#ffffff",
                                        }}
                                      >
                                        {step.submitLabel}
                                      </button>
                                    )
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {isEliminated ? (
                        <div
                          style={{
                            marginTop: "14px",
                            padding: "14px 18px",
                            borderRadius: "12px",
                            background: "#f8fafc",
                            border: "1px solid #cbd5e1",
                            color: "#334155",
                            fontSize: "13px",
                            fontWeight: 700,
                          }}
                        >
                          Evaluation concluded at Round {visibleSteps.length}. Your certificate is issued in the Certificates section.
                        </div>
                      ) : activeStepIdx + 1 < steps.length ? (
                        <div
                          style={{
                            marginTop: "14px",
                            padding: "14px 18px",
                            borderRadius: "12px",
                            background: evSoft,
                            border: `1px dashed ${evBorder}`,
                            color: evAccent,
                            fontSize: "13px",
                            fontWeight: 700,
                          }}
                        >
                          Round 0{activeStepIdx + 2} is locked — It unlocks automatically once your squad is selected from Round 0{activeStepIdx + 1}.
                        </div>
                      ) : null}
                          </>
                        );
                      })()}

                      {/* SUB-VIEW B: ROUND RESULTS BOARD (SELECTED TEAM NAME + TEAM ID) */}
                      {eventSubTab === "results" && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                          {([
                            { title: "Round 1 Qualified Squads", list: roundResults.round1 },
                            { title: "Round 2 Finalists (Top 250 Offline Grand Finale)", list: roundResults.round2 },
                            { title: "Grand Finale Winners & Internship Recognition", list: roundResults.round3 },
                          ]).map((grp) => (
                            <div key={grp.title} style={{ padding: "18px", borderRadius: "16px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
                                <strong style={{ fontSize: "15px", color: "#0f172a" }}>{grp.title}</strong>
                                <span style={{ fontSize: "11.5px", fontWeight: 800, padding: "4px 10px", borderRadius: "999px", background: "#faf5ff", color: "#7C3AED" }}>
                                  {grp.list.length} Selected Teams
                                </span>
                              </div>
                              {grp.list.length === 0 ? (
                                <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                                  Selections will appear here once published by Admin &amp; Jury Panel.
                                </p>
                              ) : (
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "10px" }}>
                                  {grp.list.map((t) => {
                                    const isPink = t.teamCategory === "Women's Only Team";
                                    return (
                                      <div
                                        key={t.teamId}
                                        style={{
                                          padding: "12px 14px",
                                          borderRadius: "12px",
                                          background: isPink ? "#fdf2f8" : "#ffffff",
                                          border: isPink ? "1px solid #fbcfe8" : "1px solid #e2e8f0",
                                        }}
                                      >
                                        <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{t.teamName}</div>
                                        <div style={{ fontSize: "11.5px", fontWeight: 800, color: isPink ? "#db2777" : "#7C3AED", marginTop: "2px" }}>
                                          ID: {t.teamId}
                                        </div>
                                        <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "3px" }}>
                                          {t.college} • {t.domain}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* SUB-VIEW C: CHECK-IN ATTENDANCE TICKET QR (GRAND FINALE ONLY) + ROOM & TABLE */}
                      {eventSubTab === "checkin" && /round\s*3|finale|winner/i.test(reg.round_status || "") && (() => {
                        const ps = reg.presentation_schedule;
                        const qrTicketPayload = `UGHAM_CHECKIN:${reg.id}`;
                        return (
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "18px" }}>
                            {/* Digital Attendance Check-In Pass (Movie-Ticket QR strictly for Volunteers) */}
                            <div style={{ padding: "22px", borderRadius: "18px", background: "linear-gradient(135deg, #1e1b4b 0%, #3b0764 100%)", color: "#ffffff", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "16px" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "14px", flexWrap: "wrap" }}>
                                <div>
                                  <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#f0abfc", letterSpacing: "0.8px", textTransform: "uppercase" }}>
                                    ATTENDANCE ENTRY TICKET
                                  </span>
                                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, margin: "6px 0 4px 0" }}>
                                    {reg.team_name}
                                  </h4>
                                  <div style={{ fontSize: "12.5px", color: "#cbd5e1" }}>
                                    Team ID: <strong style={{ color: "#ffffff" }}>{reg.id}</strong>
                                  </div>
                                  <div style={{ fontSize: "12.5px", color: "#e9d5ff", marginTop: "6px" }}>
                                    Scan ID: <strong>{checkinId}</strong>
                                  </div>
                                </div>
                                <div style={{ padding: "6px", borderRadius: "14px", background: "#ffffff", flexShrink: 0 }}>
                                  <QrCodeImage value={qrTicketPayload} size={96} alt="Team Attendance QR" />
                                </div>
                              </div>

                              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                                <button
                                  type="button"
                                  onClick={() => setShowBigQrModal(true)}
                                  style={{
                                    padding: "10px 16px",
                                    borderRadius: "10px",
                                    border: "none",
                                    background: "#ffffff",
                                    color: "#581c87",
                                    fontSize: "12.5px",
                                    fontWeight: 800,
                                    cursor: "pointer",
                                  }}
                                >
                                  Show QR Code Big ⤢
                                </button>
                                <span
                                  style={{
                                    fontSize: "11.5px",
                                    fontWeight: 800,
                                    padding: "7px 13px",
                                    borderRadius: "999px",
                                    background: reg.attendance_checked_in ? "#10b981" : "rgba(255,255,255,0.18)",
                                    color: "#ffffff",
                                  }}
                                >
                                  {reg.attendance_checked_in ? "Checked In Verified" : "Pending Desk Scan"}
                                </span>
                              </div>
                            </div>

                            {/* Right Box: ONLY Room / Hall Name & Table Number */}
                            <div style={{ padding: "22px", borderRadius: "18px", background: "#f8fafc", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "14px" }}>
                              <div>
                                <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                                  GRAND FINALE ASSIGNMENT
                                </span>
                                <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "4px 0 16px 0" }}>
                                  Room &amp; Table Allotment
                                </h4>

                                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "12px" }}>
                                  <div style={{ padding: "18px 16px", borderRadius: "14px", background: "#ffffff", border: "1.5px solid #e2e8f0" }}>
                                    <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", display: "block", textTransform: "uppercase" }}>Room / Hall Name</span>
                                    <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", color: "#7C3AED", display: "block", marginTop: "6px" }}>
                                      {ps?.roomName || "TBA"}
                                    </strong>
                                  </div>
                                  <div style={{ padding: "18px 16px", borderRadius: "14px", background: "#ffffff", border: "1.5px solid #e2e8f0" }}>
                                    <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", display: "block", textTransform: "uppercase" }}>Table Number</span>
                                    <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", color: "#C026D3", display: "block", marginTop: "6px" }}>
                                      {ps?.tableNumber || "TBA"}
                                    </strong>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Big Centered Blurred QR Modal (Attendance Ticket for Volunteer Scan) */}
                            {showBigQrModal && typeof document !== "undefined" && createPortal(
                              <div
                                onClick={(e) => {
                                  if (e.target === e.currentTarget) setShowBigQrModal(false);
                                }}
                                style={{
                                  position: "fixed",
                                  inset: 0,
                                  background: "rgba(15, 23, 42, 0.76)",
                                  backdropFilter: "blur(12px)",
                                  WebkitBackdropFilter: "blur(12px)",
                                  zIndex: 100000,
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  padding: "20px",
                                }}
                              >
                                <div className="modal-animate-in" style={{ background: "#ffffff", borderRadius: "24px", padding: "28px", maxWidth: "380px", width: "100%", textAlign: "center", boxShadow: "0 28px 70px rgba(15, 23, 42, 0.35)" }}>
                                  <div style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                                    Attendance Entry QR Ticket
                                  </div>
                                  <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "4px 0 16px 0" }}>
                                    {reg.team_name}
                                  </h4>
                                  <div style={{ display: "inline-flex", padding: "14px", borderRadius: "18px", border: "2px solid #e9d5ff", background: "#ffffff" }}>
                                    <QrCodeImage value={qrTicketPayload} size={240} alt="Large Attendance QR" />
                                  </div>
                                  <div style={{ marginTop: "12px", fontSize: "12.5px", color: "#64748b" }}>
                                    Scan ID: <strong style={{ color: "#0f172a" }}>{checkinId}</strong>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setShowBigQrModal(false)}
                                    style={{
                                      marginTop: "18px",
                                      width: "100%",
                                      padding: "12px",
                                      borderRadius: "12px",
                                      border: "none",
                                      background: evGrad,
                                      color: "#ffffff",
                                      fontSize: "14px",
                                      fontWeight: 800,
                                      cursor: "pointer",
                                    }}
                                  >
                                    Close QR Pass
                                  </button>
                                </div>
                              </div>,
                              document.body
                            )}
                          </div>
                        );
                      })()}

                      {/* SUB-VIEW D: REAL INTERACTIVE MONTHLY CALENDAR & TIMELINE */}
                      {eventSubTab === "calendar" && (() => {
                        const officialMilestones: CalendarMilestone[] = [
                          { id: "m-reg-open", date: "2026-12-08", title: "Registrations Open", type: "event", notes: "Official event portal live" },
                          { id: "m-reg-close", date: "2027-01-15", title: "Registrations Close", type: "event", notes: "Team lock deadline" },
                          { id: "m-r1-start", date: "2027-01-22", title: "Round 1 Starts", type: "event", notes: "Select problem statement & upload PPT" },
                          { id: "m-r1-end", date: "2027-01-25", title: "Round 1 Submission Ends", type: "event", notes: "Google Drive open-to-view PPT deadline" },
                          { id: "m-r1-res", date: "2027-01-30", title: "Round 1 Results", type: "event", notes: "Shortlisted teams announced" },
                          { id: "m-r2-start", date: "2027-02-01", title: "Round 2 Starts", type: "event", notes: "Prototype PPT + Video presentation opens" },
                          { id: "m-r2-end", date: "2027-02-10", title: "Round 2 Submission Ends", type: "event", notes: "Final deadline for Round 2 Drive links" },
                          { id: "m-r2-res", date: "2027-02-12", title: "Round 2 Finalists Announced", type: "event", notes: "Top 250 Finalists selected" },
                          { id: "m-finale", date: "2027-02-27", title: "Offline Grand Finale", type: "event", notes: "Physical prototype demo & Jury Q&A" },
                        ];
                        const personalMilestones: CalendarMilestone[] = workCalendar.map((w) => ({
                          id: w.id,
                          date: w.date,
                          title: w.title,
                          type: "personal",
                          notes: w.notes,
                        }));
                        return (
                          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                            <EventCalendarView
                              milestones={[...officialMilestones, ...personalMilestones]}
                              saving={savingCal}
                              onAddPersonalDate={async ({ date, title, notes }) => {
                                if (!user?.email) return;
                                setSavingCal(true);
                                const updated = [
                                  ...workCalendar,
                                  { id: "cal-" + Date.now(), date, title, tag: "Work / Event", notes },
                                ].sort((a, b) => a.date.localeCompare(b.date));
                                try {
                                  await fetch("/api/portal/profile", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ email: user.email, workCalendar: updated }),
                                  });
                                  setWorkCalendar(updated);
                                } finally {
                                  setSavingCal(false);
                                }
                              }}
                            />
                            <div style={{ padding: "18px", borderRadius: "16px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                              <strong style={{ fontSize: "14px", color: "#0f172a", display: "block", marginBottom: "10px" }}>
                                Quick Milestone Reference
                              </strong>
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "8px" }}>
                                {(matchedEd?.metadata?.timeline || []).map((item) => (
                                  <div key={item.activity} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", borderRadius: "10px", background: "#ffffff", border: "1px solid #e2e8f0" }}>
                                    <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#0f172a" }}>{item.activity}</span>
                                    <span style={{ fontSize: "11.5px", fontWeight: 800, color: "#7C3AED" }}>{item.schedule}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                        </div>

                        {/* RIGHT SCROLLABLE COLUMN: SHOWN ONLY IN ROUNDS & SUBMISSIONS */}
                        {eventSubTab === "rounds" && (
                        <div className="portal-right-scroll-rail" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                          <EventCalendarView
                            milestones={[
                              { id: "r1e", date: "2027-01-25", title: "Round 1 PPT Deadline", type: "event", notes: "Submit Google Drive PPT" },
                              { id: "r2s", date: "2027-02-01", title: "Round 2 Opens", type: "event", notes: "Video + Prototype Design" },
                              { id: "r2e", date: "2027-02-10", title: "Round 2 Submission Ends", type: "event", notes: "Upload public Drive links" },
                              { id: "r3f", date: "2027-02-27", title: "Grand Finale", type: "event", notes: "Offline Jury Evaluation" },
                              ...workCalendar.map((w) => ({
                                id: w.id,
                                date: w.date,
                                title: w.title,
                                type: "personal" as const,
                                notes: w.notes,
                              })),
                            ]}
                            saving={savingCal}
                            onAddPersonalDate={async ({ date, title, notes }) => {
                              if (!user?.email) return;
                              setSavingCal(true);
                              const updated = [
                                ...workCalendar,
                                { id: "cal-" + Date.now(), date, title, tag: "Work / Event", notes },
                              ].sort((a, b) => a.date.localeCompare(b.date));
                              try {
                                await fetch("/api/portal/profile", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ email: user.email, workCalendar: updated }),
                                });
                                setWorkCalendar(updated);
                              } finally {
                                setSavingCal(false);
                              }
                            }}
                          />

                          {/* Upcoming Round Deadlines Panel (hides completed/ended rounds automatically) */}
                          {(() => {
                            const stLower = (reg.round_status || "").toLowerCase();
                            const isR1Done = stLower.includes("round 2") || stLower.includes("round 3") || stLower.includes("winner");
                            const isR2Done = stLower.includes("round 3") || stLower.includes("winner");
                            return (
                              <div style={{ background: "#ffffff", borderRadius: "18px", border: "1px solid #e2e8f0", padding: "18px", display: "flex", flexDirection: "column", gap: "10px" }}>
                                <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "15.5px", color: "#0f172a" }}>
                                  Upcoming Round Timers
                                </strong>
                                {!isR1Done && <RoundCountdown label="Round 1 Closes" targetIso="2027-01-25T23:59:59+05:30" />}
                                {!isR2Done && <RoundCountdown label="Round 2 Closes" targetIso="2027-02-10T23:59:59+05:30" />}
                                <RoundCountdown label="Grand Finale" targetIso="2027-02-27T09:00:00+05:30" />
                              </div>
                            );
                          })()}

                          {/* Big Premium Event Timeline Card */}
                          {(() => {
                            const tl =
                              matchedEd?.metadata?.timeline && matchedEd.metadata.timeline.length > 0
                                ? matchedEd.metadata.timeline
                                : [
                                    { activity: "Registration Opens", schedule: "Dec 8, 2026" },
                                    { activity: "Registration Closes", schedule: "Jan 15, 2027" },
                                    { activity: "Round 1 Starts", schedule: "Jan 22, 2027" },
                                    { activity: "Round 1 Ends", schedule: "Jan 25, 2027" },
                                    { activity: "Round 1 Results", schedule: "Jan 30, 2027" },
                                    { activity: "Round 2 Starts", schedule: "Feb 01, 2027" },
                                    { activity: "Round 2 Ends", schedule: "Feb 10, 2027" },
                                    { activity: "Round 2 Results", schedule: "Feb 12, 2027" },
                                    { activity: "Offline Grand Finale", schedule: "Feb 27, 2027" },
                                  ];
                            return (
                              <div style={{ background: "#ffffff", borderRadius: "18px", border: `1.5px solid ${evBorder}`, padding: "20px", display: "flex", flexDirection: "column", gap: "12px", boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)" }}>
                                <div>
                                  <span style={{ fontSize: "10.5px", fontWeight: 800, color: evAccent, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                                    Official Schedule
                                  </span>
                                  <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, color: "#0f172a", display: "block", marginTop: "2px" }}>
                                    Event Timeline
                                  </strong>
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                  {tl.map((item, idx) => (
                                    <div
                                      key={idx}
                                      style={{
                                        padding: "10px 12px",
                                        borderRadius: "10px",
                                        background: idx % 2 === 0 ? evSoft : "#f8fafc",
                                        border: "1px solid #e2e8f0",
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        gap: "10px",
                                      }}
                                    >
                                      <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{item.activity}</span>
                                      <span style={{ fontSize: "12px", fontWeight: 800, color: evAccent, whiteSpace: "nowrap" }}>{item.schedule}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Team Quick Card */}
                          <div style={{ background: "#ffffff", borderRadius: "18px", border: "1px solid #e2e8f0", padding: "18px", display: "flex", flexDirection: "column", gap: "10px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "15px", color: "#0f172a" }}>
                                Team Roster ({reg.members?.length || 1})
                              </strong>
                              <code style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", background: "#faf5ff", padding: "3px 8px", borderRadius: "6px" }}>
                                {checkinId}
                              </code>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                              {(reg.members || []).map((m, idx) => (
                                <div key={idx} style={{ padding: "8px 10px", borderRadius: "9px", background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                  <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#0f172a" }}>{m.name}</span>
                                  <span style={{ fontSize: "10.5px", fontWeight: 700, color: "#7C3AED" }}>{m.role || "Member"}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                        )}
                      </div>

                      {/* Jury Feedback & Internship Purpose */}
                      {(reg.jury_feedback || reg.internship_reason) && (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px", marginTop: "24px" }}>
                          {reg.jury_feedback && (
                            <div
                              style={{
                                padding: "16px 20px",
                                borderRadius: "14px",
                                background: "#f8fafc",
                                border: "1px solid #cbd5e1",
                              }}
                            >
                              <span style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                                Jury Feedback
                              </span>
                              <p style={{ margin: 0, fontSize: "13.5px", color: "#0f172a", lineHeight: 1.5 }}>
                                {reg.jury_feedback}
                              </p>
                            </div>
                          )}

                          {reg.internship_reason && (
                            <div
                              style={{
                                padding: "16px 20px",
                                borderRadius: "14px",
                                background: "#f8fafc",
                                border: "1px solid #cbd5e1",
                              }}
                            >
                              <span style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                                Internship Evaluation Purpose
                              </span>
                              <p style={{ margin: 0, fontSize: "13.5px", color: "#0f172a", lineHeight: 1.5 }}>
                                {reg.internship_reason}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      <div style={{ marginTop: "22px", paddingTop: "18px", borderTop: "1px solid #f1f5f9", display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
                        <span style={{ fontSize: "11.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                          Squad Members:
                        </span>
                        {(reg.members || []).map((m, mIdx) => (
                          <span
                            key={mIdx}
                            style={{
                              background: "#f1f5f9",
                              color: "#334155",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              fontSize: "12px",
                              fontWeight: 700,
                            }}
                          >
                            {m.name} ({m.role || "Member"})
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </>
            )}

            {/* Past Events Scrollable Archive inside My Events */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: "24px",
                border: "1.5px solid #e2e8f0",
                padding: "clamp(20px, 3.5vw, 30px)",
                marginTop: "6px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "18px" }}>
                <div>
                  <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 4px 0" }}>
                    Past Events Archive ({pastRegistrations.length})
                  </h3>
                  <p style={{ color: "#64748b", fontSize: "13px", margin: 0 }}>
                    Swipe or scroll horizontally to review completed events, final standings, and certificates.
                  </p>
                </div>
              </div>

              {pastRegistrations.length === 0 ? (
                <div
                  style={{
                    background: "#f8fafc",
                    borderRadius: "14px",
                    border: "1px dashed #cbd5e1",
                    padding: "36px 20px",
                    textAlign: "center",
                    color: "#64748b",
                    fontSize: "13.5px",
                  }}
                >
                  No completed past events recorded yet.
                </div>
              ) : (
                <div
                  className="hide-scrollbar"
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    gap: "18px",
                    overflowX: "auto",
                    scrollSnapType: "x mandatory",
                    paddingBottom: "4px",
                    WebkitOverflowScrolling: "touch",
                  }}
                >
                  {pastRegistrations.map((ev, idx) => (
                    <div
                      key={ev.id}
                      className="glacier-card"
                      style={{
                        flex: "0 0 min(380px, 85vw)",
                        scrollSnapAlign: "start",
                        background: "#f8fafc",
                        borderRadius: "18px",
                        border: "1.5px solid #e2e8f0",
                        padding: "20px 22px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        gap: "12px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
                        <div>
                          <span style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                            #{idx + 1} • {new Date(ev.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })} • {ev.domain}
                          </span>
                          <h4 style={{ fontSize: "17px", fontWeight: 900, color: "#0f172a", margin: "4px 0 0 0" }}>
                            {getEventDisplayTitle(ev.event_name, editions)}
                          </h4>
                        </div>

                        <span
                          style={{
                            padding: "4px 10px",
                            borderRadius: "8px",
                            background: "#ffffff",
                            border: "1px solid #cbd5e1",
                            color: "#0f172a",
                            fontSize: "11.5px",
                            fontWeight: 800,
                          }}
                        >
                          Completed
                        </span>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                          gap: "12px",
                          padding: "12px 14px",
                          borderRadius: "10px",
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <div>
                          <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700, display: "block" }}>Squad Name</span>
                          <strong style={{ fontSize: "13.5px", color: "#0f172a" }}>{ev.team_name}</strong>
                        </div>
                        <div>
                          <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700, display: "block" }}>Final Outcome</span>
                          <strong style={{ fontSize: "13.5px", color: "#0f172a" }}>{ev.round_status || "Participated"}</strong>
                        </div>
                        <div>
                          <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700, display: "block" }}>Internship Status</span>
                          <strong style={{ fontSize: "13.5px", color: ev.internship_selected ? "#7C3AED" : "#475569" }}>
                            {ev.internship_selected ? "Selected" : "Completed"}
                          </strong>
                        </div>
                      </div>

                      {ev.jury_feedback && (
                        <div style={{ fontSize: "13px", color: "#475569", lineHeight: 1.5 }}>
                          <strong style={{ color: "#0f172a" }}>Jury Note:</strong> {ev.jury_feedback}
                        </div>
                      )}

                      {ev.internship_reason && (
                        <div style={{ fontSize: "13px", color: "#475569", lineHeight: 1.5 }}>
                          <strong style={{ color: "#0f172a" }}>Internship Note:</strong> {ev.internship_reason}
                        </div>
                      )}

                      {ev.certificate_issued && (
                        <div style={{ display: "flex", justifyContent: "flex-end" }}>
                          <button
                            type="button"
                            onClick={() => switchPortalTab("certificates")}
                            className="glacier-btn"
                            style={{
                              padding: "8px 16px",
                              borderRadius: "8px",
                              border: "1.5px solid transparent",
                              background: LOGO_GRADIENT,
                              color: "#ffffff",
                              fontSize: "12px",
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            View Issued Certificate →
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
              </>
            )}
          </div>
          );
        })()}

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* VIEW 3: CERTIFICATES (ADMIN-ISSUED CREDENTIALS)                */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {activeTab === "certificates" && (
          <div className="step-animate-in" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <div>
              <h2 style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px 0" }}>
                Certificates
              </h2>
              <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>
                Official event certificates verified and dispatched by Ugham Administration.
              </p>
            </div>

            {certificateRecords.length === 0 ? (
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
                No certificates have been issued to your account yet. Certificates are issued automatically upon round completion.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
                {certificateRecords.map((cert, idx) => (
                  <div
                    key={cert.id}
                    className="glacier-card step-animate-in"
                    style={{
                      animationDelay: `${idx * 90}ms`,
                      background: "#ffffff",
                      borderRadius: "20px",
                      border: "1.5px solid #e2e8f0",
                      padding: "26px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "18px",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                        <div
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "10px",
                            background: "#f1f5f9",
                            color: "#7C3AED",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                            <circle cx="12" cy="8" r="6"></circle>
                            <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"></path>
                          </svg>
                        </div>
                        <span style={{ fontSize: "11px", fontWeight: 800, padding: "4px 10px", borderRadius: "6px", background: "rgba(124, 58, 237, 0.1)", color: "#7C3AED" }}>
                          Verified &amp; Issued
                        </span>
                      </div>

                      <h3 style={{ fontSize: "17px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px 0" }}>
                        {cert.certificate_title || "Certificate of Participation"}
                      </h3>
                      <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#475569", marginBottom: "10px" }}>
                        {getEventDisplayTitle(cert.event_name, editions)}
                      </div>

                      <div style={{ fontSize: "12.5px", color: "#64748b", display: "flex", flexDirection: "column", gap: "4px" }}>
                        <span>Recipient: <strong style={{ color: "#0f172a" }}>{user.name}</strong></span>
                        <span>Squad: <strong style={{ color: "#0f172a" }}>{cert.team_name}</strong></span>
                        <span>
                          Issued:{" "}
                          <strong>
                            {new Date(cert.certificate_issued_at || cert.created_at).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewCertificate(cert)}
                      className="glacier-btn"
                      style={{
                        width: "100%",
                        padding: "11px 16px",
                        borderRadius: "10px",
                        border: "1.5px solid transparent",
                        background: LOGO_GRADIENT,
                        color: "#ffffff",
                        fontSize: "13px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      View &amp; Download Certificate →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* VIEW 4: SUPPORT DESK (PER-EVENT SUPPORT TICKETS)               */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {activeTab === "support" && (() => {
          const eventOptions =
            editions.length > 0
              ? editions.map((ed) => ({ value: ed.slug, label: ed.title }))
              : [
                  { value: "shepitch_chennai", label: "ShePitch Chennai Edition 2" },
                  { value: "shepitch_coimbatore", label: "ShePitch Coimbatore Edition" },
                  { value: "hackpick", label: "HackPick 2026" },
                ];
          const filteredTickets =
            supportFilterEvent === "all"
              ? supportTickets
              : supportTickets.filter((t) => (t.eventSlug || "") === supportFilterEvent);

          const handleSubmitEventTicket = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!user?.email || !supportEventSlug || !supportTitle.trim() || !supportMessage.trim()) return;
            setSubmittingTicket(true);
            setSupportNotice("");
            const evLabel = eventOptions.find((o) => o.value === supportEventSlug)?.label || supportEventSlug;
            try {
              const res = await fetch("/api/support-queries", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  userName: user.name,
                  userEmail: user.email,
                  collegeName: user.college,
                  eventSlug: supportEventSlug,
                  eventName: evLabel,
                  category: supportCategory,
                  title: supportTitle.trim(),
                  message: supportMessage.trim(),
                }),
              });
              const data = await res.json();
              if (!res.ok || !data.success) throw new Error(data.error || "Failed to send ticket.");
              setSupportTitle("");
              setSupportMessage("");
              setSupportNotice(`Ticket ${data.query?.id || ""} raised for ${evLabel}.`);
              void loadStudentSupportAndFeedback(user.email);
            } catch (err: any) {
              setSupportNotice(err.message || "Error submitting ticket.");
            } finally {
              setSubmittingTicket(false);
            }
          };

          return (
            <div className="step-animate-in" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              <div>
                <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "0 0 4px 0" }}>
                  Support Desk
                </h2>
                <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>
                  Select your specific event below to raise a dedicated support ticket and track its resolution.
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: "22px", alignItems: "start" }}>
                <form
                  onSubmit={handleSubmitEventTicket}
                  style={{
                    background: "#ffffff",
                    borderRadius: "22px",
                    border: "1.5px solid #e2e8f0",
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      RAISE EVENT TICKET
                    </span>
                    <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "19px", fontWeight: 900, margin: "4px 0 0", color: "#0f172a" }}>
                      New Event Support Request
                    </h3>
                  </div>

                  {supportNotice && (
                    <div style={{ padding: "11px 14px", borderRadius: "10px", background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", fontSize: "13px", fontWeight: 700 }}>
                      ✓ {supportNotice}
                    </div>
                  )}

                  <div>
                    <label className="admin-studio-label">Select Event *</label>
                    <CustomSelect compact options={eventOptions} value={supportEventSlug} onChange={setSupportEventSlug} />
                  </div>

                  <div>
                    <label className="admin-studio-label">Topic Category *</label>
                    <CustomSelect compact options={SUPPORT_CATEGORY_OPTIONS} value={supportCategory} onChange={setSupportCategory} />
                  </div>

                  <div>
                    <label className="admin-studio-label">Ticket Subject *</label>
                    <input
                      type="text"
                      required
                      className="admin-studio-input"
                      placeholder="Short summary of your issue..."
                      value={supportTitle}
                      onChange={(e) => setSupportTitle(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="admin-studio-label">Detailed Message *</label>
                    <textarea
                      rows={4}
                      required
                      className="admin-studio-textarea"
                      placeholder="Share your squad ID, issue description, or link details..."
                      value={supportMessage}
                      onChange={(e) => setSupportMessage(e.target.value)}
                    />
                  </div>

                  <button type="submit" disabled={submittingTicket} className="admin-studio-btn primary">
                    {submittingTicket ? "Submitting Ticket..." : "Submit Event Support Ticket →"}
                  </button>
                </form>

                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: "22px",
                    border: "1.5px solid #e2e8f0",
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                    <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                      My Event Tickets ({filteredTickets.length})
                    </h3>
                    <div style={{ minWidth: "180px" }}>
                      <CustomSelect
                        compact
                        options={[{ value: "all", label: "All Events" }, ...eventOptions]}
                        value={supportFilterEvent}
                        onChange={setSupportFilterEvent}
                      />
                    </div>
                  </div>

                  {filteredTickets.length === 0 ? (
                    <div style={{ padding: "36px 20px", textAlign: "center", background: "#f8fafc", borderRadius: "14px", border: "1.5px dashed #cbd5e1", color: "#64748b", fontSize: "13.5px" }}>
                      No support tickets submitted for this event selection yet.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      {filteredTickets.map((tk) => (
                        <div key={tk.id} style={{ padding: "16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "8px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                            <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", background: "rgba(124, 58, 237, 0.1)", padding: "3px 9px", borderRadius: "6px" }}>
                              {tk.eventName || getEventDisplayTitle(tk.eventSlug || "general", editions)}
                            </span>
                            <span
                              style={{
                                fontSize: "10.5px",
                                fontWeight: 800,
                                padding: "3px 8px",
                                borderRadius: "999px",
                                background: tk.status === "solved" ? "#faf5ff" : "#fef3c7",
                                color: tk.status === "solved" ? "#7C3AED" : "#b45309",
                                textTransform: "uppercase",
                              }}
                            >
                              {tk.status}
                            </span>
                          </div>
                          <strong style={{ fontSize: "14.5px", color: "#0f172a" }}>{tk.title}</strong>
                          <p style={{ margin: 0, fontSize: "13px", color: "#475569", lineHeight: 1.5 }}>{tk.message}</p>
                          <div style={{ fontSize: "11.5px", color: "#64748b", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
                            <span>Ticket: <code>{tk.id}</code> • {tk.category}</span>
                            <span>{new Date(tk.createdAt).toLocaleDateString("en-IN")}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* VIEW 5: FEEDBACK & REVIEW PAGE                                 */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {activeTab === "feedback" && (() => {
          const eventOptions =
            editions.length > 0
              ? editions.map((ed) => ({ value: ed.slug, label: ed.title }))
              : [
                  { value: "shepitch_chennai", label: "ShePitch Chennai Edition 2" },
                  { value: "shepitch_coimbatore", label: "ShePitch Coimbatore Edition" },
                  { value: "hackpick", label: "HackPick 2026" },
                ];

          const handleSubmitReview = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!user?.email || !feedbackComment.trim()) return;
            setSubmittingFeedback(true);
            setFeedbackNotice("");
            const evLabel = eventOptions.find((o) => o.value === feedbackEventSlug)?.label || feedbackEventSlug;
            try {
              const res = await fetch("/api/feedback", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  userName: user.name,
                  userEmail: user.email,
                  collegeName: user.college,
                  eventSlug: feedbackEventSlug,
                  eventName: evLabel,
                  rating: feedbackRating,
                  category: feedbackCategory,
                  comment: feedbackComment.trim(),
                }),
              });
              const data = await res.json();
              if (!res.ok || !data.success) throw new Error(data.error || "Unable to save feedback.");
              setFeedbackComment("");
              setFeedbackRating(5);
              setFeedbackNotice("Thank you! Your event review has been recorded.");
              void loadStudentSupportAndFeedback(user.email);
            } catch (err: any) {
              setFeedbackNotice(err.message || "Submission failed.");
            } finally {
              setSubmittingFeedback(false);
            }
          };

          return (
            <div className="step-animate-in" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "0 0 4px 0" }}>
                    Feedback &amp; Review Hub
                  </h2>
                  <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>
                    Share detailed programme feedback or rate your experience on Community Reviews.
                  </p>
                </div>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <Link href="/feedback" className="admin-studio-btn primary" style={{ textDecoration: "none" }}>
                    Open Full Feedback Form →
                  </Link>
                  <Link href="/reviews" className="admin-studio-btn" style={{ textDecoration: "none" }}>
                    Open 5-Star Community Reviews ↗
                  </Link>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: "22px", alignItems: "start" }}>
                <form
                  onSubmit={handleSubmitReview}
                  style={{
                    background: "#ffffff",
                    borderRadius: "22px",
                    border: "1.5px solid #e2e8f0",
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "19px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                    Write an Event Review
                  </h3>

                  {feedbackNotice && (
                    <div style={{ padding: "11px 14px", borderRadius: "10px", background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", fontSize: "13px", fontWeight: 700 }}>
                      ✓ {feedbackNotice}
                    </div>
                  )}

                  <div>
                    <label className="admin-studio-label">Event / Arena *</label>
                    <CustomSelect compact options={eventOptions} value={feedbackEventSlug} onChange={setFeedbackEventSlug} />
                  </div>

                  <div>
                    <label className="admin-studio-label">Review Focus *</label>
                    <CustomSelect compact options={FEEDBACK_CATEGORY_OPTIONS} value={feedbackCategory} onChange={setFeedbackCategory} />
                  </div>

                  <div>
                    <label className="admin-studio-label">Overall Rating ({feedbackRating} / 5)</label>
                    <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setFeedbackRating(star)}
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "10px",
                            border: star <= feedbackRating ? "1.5px solid #f59e0b" : "1.5px solid #cbd5e1",
                            background: star <= feedbackRating ? "rgba(245, 158, 11, 0.14)" : "#ffffff",
                            color: star <= feedbackRating ? "#d97706" : "#94a3b8",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                          aria-label={`Rate ${star} stars`}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill={star <= feedbackRating ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                          </svg>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="admin-studio-label">Your Review *</label>
                    <textarea
                      rows={4}
                      required
                      className="admin-studio-textarea"
                      placeholder="What worked well and what can we make even better?"
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                    />
                  </div>

                  <button type="submit" disabled={submittingFeedback} className="admin-studio-btn primary">
                    {submittingFeedback ? "Submitting Review..." : "Submit Feedback & Review →"}
                  </button>
                </form>

                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: "22px",
                    border: "1.5px solid #e2e8f0",
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                    Your Submitted Reviews ({feedbackList.length})
                  </h3>

                  {feedbackList.length === 0 ? (
                    <div style={{ padding: "36px 20px", textAlign: "center", background: "#f8fafc", borderRadius: "14px", border: "1.5px dashed #cbd5e1", color: "#64748b", fontSize: "13.5px" }}>
                      Share your first review using the form alongside.
                    </div>
                  ) : (
                    feedbackList.map((fb) => (
                      <div key={fb.id} style={{ padding: "16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "6px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <strong style={{ fontSize: "14px", color: "#0f172a" }}>{fb.eventName}</strong>
                          <span style={{ fontSize: "12px", fontWeight: 800, color: "#d97706" }}>
                            {"★".repeat(fb.rating)}{"☆".repeat(Math.max(0, 5 - fb.rating))} ({fb.rating}/5)
                          </span>
                        </div>
                        <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#7C3AED" }}>{fb.category}</span>
                        <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#475569", lineHeight: 1.5 }}>{fb.comment}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ── ROUND LINK SUBMISSION MODAL (PERSISTED TO BACKEND & ADMIN TEAMS TAB) ── */}
      {submissionModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setSubmissionModal(null)}
        >
          <div
            className="modal-animate-in"
            style={{
              background: "#ffffff",
              borderRadius: "24px",
              padding: "32px",
              maxWidth: "520px",
              width: "100%",
              boxShadow: "0 25px 60px rgba(0, 0, 0, 0.25)",
              border: "1.5px solid #e2e8f0",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <span style={{ fontSize: "11px", fontWeight: 800, background: LOGO_GRADIENT, color: "#ffffff", padding: "4px 10px", borderRadius: "6px", textTransform: "uppercase" }}>
                Round {submissionModal.roundNumber} Submission
              </span>
              <button
                type="button"
                onClick={() => setSubmissionModal(null)}
                style={{ background: "transparent", border: "none", fontSize: "18px", cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>
            <h3 style={{ fontSize: "19px", fontWeight: 900, color: "#0f172a", margin: "0 0 8px 0" }}>
              {submissionModal.roundLabel}
            </h3>
            <p style={{ color: "#64748b", fontSize: "13.5px", margin: "0 0 18px 0", lineHeight: 1.5 }}>
              Paste your shared Google Drive, GitHub repository, or video demonstration URLs. Submitted links immediately sync with Jury &amp; Admin review panels.
            </p>
            {submissionSuccess ? (
              <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(124, 58, 237, 0.08)", border: "1.5px solid rgba(124, 58, 237, 0.3)", color: "#7C3AED", fontWeight: 700, fontSize: "14px", textAlign: "center" }}>
                ✓ Deliverable links saved and synced with Admin &amp; Jury Panels!
              </div>
            ) : (
              <form onSubmit={handleRoundLinksSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {submissionModal.roundNumber === 1 && (() => {
                  const edMatch = editions.find((e) => e.slug === submissionModal.eventSlug) || editions.find((e) => e.slug === "hackpick");
                  const domainList = edMatch?.domains && edMatch.domains.length > 0 ? edMatch.domains : ["AI & ML", "Cloud Computing", "FinTech", "SAAS", "Cybersecurity", "Open Innovation"];
                  const psMap = edMatch?.metadata?.problemStatementsByDomain || {};
                  const currentProblems = psMap[subDomain] || [
                    `${subDomain || "General"} — Industry Challenge 01`,
                    `${subDomain || "General"} — Industry Challenge 02`,
                    `${subDomain || "General"} — Open Problem Statement`,
                  ];
                  return (
                    <>
                      <div>
                        <label style={{ display: "block", fontSize: "11.5px", fontWeight: 800, color: "#334155", textTransform: "uppercase", marginBottom: "6px" }}>
                          Select Domain *
                        </label>
                        <CustomSelect
                          compact
                          options={domainList.map((d) => ({ value: d, label: d }))}
                          value={subDomain}
                          onChange={(nextDom) => {
                            setSubDomain(nextDom);
                            const nextList = psMap[nextDom] || [`${nextDom} — Industry Challenge 01`];
                            setSubProblem(nextList[0] || "");
                          }}
                          placeholder="Select Domain..."
                        />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "11.5px", fontWeight: 800, color: "#334155", textTransform: "uppercase", marginBottom: "6px" }}>
                          Select Problem Statement *
                        </label>
                        <CustomSelect
                          compact
                          searchable
                          options={currentProblems.map((p) => ({ value: p, label: p }))}
                          value={subProblem || currentProblems[0]}
                          onChange={(val) => setSubProblem(val)}
                          placeholder="Select Problem Statement..."
                        />
                      </div>
                    </>
                  );
                })()}

                <div>
                  <label style={{ display: "block", fontSize: "11.5px", fontWeight: 800, color: "#334155", textTransform: "uppercase", marginBottom: "6px" }}>
                    {submissionModal.roundNumber === 1
                      ? "Google Drive PPT Link (Open to View) *"
                      : submissionModal.roundNumber === 2
                      ? "Prototype Design PPT Google Drive Link (Open to View) *"
                      : "Grand Finale Presentation Deck Link *"}
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://drive.google.com/file/d/... (Set Viewer Access)"
                    value={primaryLink}
                    onChange={(e) => setPrimaryLink(e.target.value)}
                    style={{ width: "100%", height: "44px", padding: "10px 14px", borderRadius: "10px", border: "1.5px solid #cbd5e1", fontSize: "13.5px", outline: "none", boxSizing: "border-box" }}
                  />
                </div>

                {submissionModal.roundNumber !== 3 && (
                  <div>
                    <label style={{ display: "block", fontSize: "11.5px", fontWeight: 800, color: "#334155", textTransform: "uppercase", marginBottom: "6px" }}>
                      {submissionModal.roundNumber === 1
                        ? "Optional Video Overview Drive Link"
                        : "Video Presentation Google Drive Link (Open to View) *"}
                    </label>
                    <input
                      type="url"
                      required={submissionModal.roundNumber === 2}
                      placeholder="https://drive.google.com/file/d/... (Set Anyone with link can view)"
                      value={secondaryLink}
                      onChange={(e) => setSecondaryLink(e.target.value)}
                      style={{ width: "100%", height: "44px", padding: "10px 14px", borderRadius: "10px", border: "1.5px solid #cbd5e1", fontSize: "13.5px", outline: "none", boxSizing: "border-box" }}
                    />
                  </div>
                )}

                {submissionModal.roundNumber !== 3 && (
                  <label style={{ display: "flex", alignItems: "flex-start", gap: "8px", padding: "10px 12px", borderRadius: "10px", background: "#faf5ff", border: "1px solid #e9d5ff", fontSize: "12px", color: "#581c87", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={drivePublicConfirmed}
                      required
                      onChange={(e) => setDrivePublicConfirmed(e.target.checked)}
                      style={{ marginTop: "2px", accentColor: "#7C3AED" }}
                    />
                    <span>Note: My Google Drive link sharing is set to <strong>&ldquo;Anyone with the link can view&rdquo;</strong> so Jury can open it without permission blocks.</span>
                  </label>
                )}

                {submissionModal.roundNumber === 3 && (
                  <div>
                    <label style={{ display: "block", fontSize: "11.5px", fontWeight: 800, color: "#334155", textTransform: "uppercase", marginBottom: "6px" }}>
                      Presentation Notes (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Key architecture metrics or demo credentials..."
                      value={submissionNotes}
                      onChange={(e) => setSubmissionNotes(e.target.value)}
                      style={{ width: "100%", height: "44px", padding: "10px 14px", borderRadius: "10px", border: "1.5px solid #cbd5e1", fontSize: "13.5px", outline: "none", boxSizing: "border-box" }}
                    />
                  </div>
                )}

                <div style={{ display: "flex", gap: "10px", marginTop: "4px" }}>
                  <button
                    type="submit"
                    disabled={submittingLinks}
                    className="glacier-btn"
                    style={{
                      flex: 1,
                      height: "44px",
                      borderRadius: "10px",
                      background: LOGO_GRADIENT,
                      color: "#ffffff",
                      border: "1.5px solid transparent",
                      fontSize: "13.5px",
                      fontWeight: 800,
                      cursor: submittingLinks ? "wait" : "pointer",
                    }}
                  >
                    {submittingLinks ? "Saving Links..." : "Confirm Submission"}
                  </button>
                  <button
                    type="button"
                    className="glacier-btn"
                    onClick={() => setSubmissionModal(null)}
                    style={{ padding: "0 16px", height: "44px", borderRadius: "10px", border: "1.5px solid #cbd5e1", background: "#ffffff", color: "#475569", fontSize: "13px", fontWeight: 700, cursor: "pointer" }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── PRINTABLE CERTIFICATE PREVIEW MODAL ── */}
      {previewCertificate && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.72)",
            backdropFilter: "blur(10px)",
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setPreviewCertificate(null)}
        >
          <div
            className="modal-animate-in"
            style={{
              background: "#ffffff",
              borderRadius: "20px",
              padding: "36px",
              maxWidth: "700px",
              width: "100%",
              boxShadow: "0 25px 70px rgba(0,0,0,0.35)",
              border: "2px solid #0f172a",
              textAlign: "center",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ border: "1.5px solid #cbd5e1", padding: "32px 24px", borderRadius: "12px", background: "#fcfcfd" }}>
              <div style={{ fontSize: "12px", fontWeight: 800, letterSpacing: "2px", color: "#64748b", textTransform: "uppercase", marginBottom: "8px" }}>
                UGHAM INNOVATION STUDIO
              </div>
              <h2 style={{ fontSize: "26px", fontWeight: 900, color: "#0f172a", margin: "0 0 10px 0" }}>
                {previewCertificate.certificate_title || "Certificate of Participation"}
              </h2>
              <p style={{ fontSize: "14px", color: "#475569", margin: "0 0 22px 0" }}>
                This certificate is proudly presented to
              </p>
              <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", borderBottom: "2px solid #0f172a", display: "inline-block", padding: "4px 24px", marginBottom: "16px" }}>
                {user.name}
              </div>
              <p style={{ fontSize: "14px", color: "#475569", lineHeight: 1.6, maxWidth: "520px", margin: "0 auto 24px" }}>
                representing <strong>{previewCertificate.college_name}</strong> as part of squad{" "}
                <strong>{previewCertificate.team_name}</strong> in{" "}
                <strong>{getEventDisplayTitle(previewCertificate.event_name, editions)}</strong>.
              </p>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#64748b", borderTop: "1px solid #e2e8f0", paddingTop: "14px", flexWrap: "wrap", gap: "8px" }}>
                <span>Certificate ID: <strong style={{ color: "#0f172a" }}>{previewCertificate.id}</strong></span>
                <span>Issued: <strong style={{ color: "#0f172a" }}>{new Date(previewCertificate.certificate_issued_at || previewCertificate.created_at).toLocaleDateString("en-IN")}</strong></span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginTop: "20px" }}>
              <button
                type="button"
                onClick={() => window.print()}
                className="glacier-btn"
                style={{ padding: "11px 22px", borderRadius: "10px", border: "1.5px solid transparent", background: LOGO_GRADIENT, color: "#ffffff", fontSize: "13px", fontWeight: 800, cursor: "pointer" }}
              >
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setPreviewCertificate(null)}
                className="glacier-btn"
                style={{ padding: "11px 18px", borderRadius: "10px", border: "1.5px solid #cbd5e1", background: "#ffffff", color: "#475569", fontSize: "13px", fontWeight: 700, cursor: "pointer" }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── FIRST-LOGIN CHANGE PASSWORD MODAL (SKIPPABLE, CENTERED BLURRED) ── */}
      {showFirstLoginPwModal && typeof document !== "undefined" && createPortal(
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.62)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "24px",
              padding: "30px 28px",
              maxWidth: "460px",
              width: "100%",
              boxShadow: "0 28px 70px rgba(15, 23, 42, 0.3)",
              border: "1.5px solid #e5ccff",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", letterSpacing: "0.08em", textTransform: "uppercase" }}>
              Account Security Notice
            </span>
            <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "6px 0 8px" }}>
              Change Your Default Password
            </h3>
            <p style={{ fontSize: "13.5px", color: "#64748b", margin: "0 0 18px", lineHeight: 1.55 }}>
              You logged in with the default password (<code>UGHAM2026</code>). For better security, we recommend setting your own password now — or you can skip for later.
            </p>

            {flErr && (
              <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#fef2f2", border: "1.5px solid #fecaca", color: "#dc2626", fontSize: "13px", fontWeight: 700, marginBottom: "12px" }}>
                {flErr}
              </div>
            )}
            {flMsg && (
              <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#ecfdf5", border: "1.5px solid #a7f3d0", color: "#065f46", fontSize: "13px", fontWeight: 700, marginBottom: "12px" }}>
                ✓ {flMsg}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setFlErr("");
                setFlMsg("");
                if (flNewPass.trim().length < 6) {
                  setFlErr("Password must be at least 6 characters long.");
                  return;
                }
                if (flNewPass !== flConfirmPass) {
                  setFlErr("Passwords do not match.");
                  return;
                }
                setFlBusy(true);
                try {
                  const res = await fetch("/api/portal/auth/otp", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "change-direct",
                      email: user.email,
                      newPassword: flNewPass.trim(),
                    }),
                  });
                  const data = await res.json();
                  if (!data.success) {
                    setFlErr(data.error || "Could not update password.");
                  } else {
                    setFlMsg("Password updated securely!");
                    sessionStorage.removeItem("ugham_needs_pw_change");
                    setTimeout(() => setShowFirstLoginPwModal(false), 900);
                  }
                } catch {
                  setFlErr("Network error while updating password.");
                } finally {
                  setFlBusy(false);
                }
              }}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <input
                type="password"
                required
                placeholder="New password (min 6 characters)"
                value={flNewPass}
                onChange={(e) => setFlNewPass(e.target.value)}
                disabled={flBusy}
                style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1.5px solid #cbd5e1", fontSize: "14px", outline: "none" }}
              />
              <input
                type="password"
                required
                placeholder="Confirm new password"
                value={flConfirmPass}
                onChange={(e) => setFlConfirmPass(e.target.value)}
                disabled={flBusy}
                style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1.5px solid #cbd5e1", fontSize: "14px", outline: "none" }}
              />

              <div style={{ display: "flex", gap: "10px", marginTop: "6px", flexWrap: "wrap" }}>
                <button
                  type="submit"
                  disabled={flBusy}
                  style={{
                    flex: "1 1 180px",
                    height: "46px",
                    borderRadius: "12px",
                    border: "none",
                    background: "linear-gradient(135deg, #6200EA 0%, #C000D8 100%)",
                    color: "#ffffff",
                    fontSize: "14px",
                    fontWeight: 800,
                    cursor: flBusy ? "wait" : "pointer",
                  }}
                >
                  {flBusy ? "Saving..." : "Update Password"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.removeItem("ugham_needs_pw_change");
                    setShowFirstLoginPwModal(false);
                  }}
                  style={{
                    height: "46px",
                    padding: "0 18px",
                    borderRadius: "12px",
                    border: "1.5px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontSize: "13.5px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Skip for Now
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── STANDALONE JOIN TEAM BY TEAM CODE MODAL (NEW STUDENTS) ── */}
      {showStandaloneJoinModal && typeof document !== "undefined" && createPortal(
        <div
          onClick={() => setShowStandaloneJoinModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.62)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: "24px",
              padding: "28px 26px",
              maxWidth: "460px",
              width: "100%",
              boxShadow: "0 28px 70px rgba(15, 23, 42, 0.3)",
              border: "1.5px solid #e5ccff",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={() => setShowStandaloneJoinModal(false)}
              aria-label="Close"
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                width: "34px",
                height: "34px",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                background: "#f8fafc",
                color: "#475569",
                fontSize: "18px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              ×
            </button>

            <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", letterSpacing: "0.08em", textTransform: "uppercase" }}>
              Join Existing Squad
            </span>
            <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "23px", fontWeight: 900, color: "#0f172a", margin: "4px 0 8px" }}>
              Join a Team via Team Code
            </h3>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 18px", lineHeight: 1.5 }}>
              Enter the Team Code shared by your squad leader. Your request will appear inside their <strong>Invite Member → Invitations to Accept</strong> tab.
            </p>

            {standaloneFeedback && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  background: standaloneFeedback.ok ? "#ecfdf5" : "#fef2f2",
                  border: `1.5px solid ${standaloneFeedback.ok ? "#a7f3d0" : "#fecaca"}`,
                  color: standaloneFeedback.ok ? "#065f46" : "#dc2626",
                  fontSize: "13px",
                  fontWeight: 700,
                  marginBottom: "14px",
                }}
              >
                {standaloneFeedback.msg}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!standaloneCode.trim() || standaloneBusy) return;
                setStandaloneBusy(true);
                setStandaloneFeedback(null);
                try {
                  const res = await fetch("/api/portal/team-invite", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "request_join",
                      teamCode: standaloneCode.trim().toUpperCase(),
                      fromName: user.name,
                      fromEmail: user.email,
                      targetName: user.name,
                      targetEmail: user.email,
                      targetPhone: standalonePhone.trim() || undefined,
                    }),
                  });
                  const data = await res.json();
                  if (!data.success) {
                    setStandaloneFeedback({ ok: false, msg: data.error || "Could not send join request." });
                  } else {
                    setStandaloneFeedback({
                      ok: true,
                      msg: `Join request sent to team ${standaloneCode.trim().toUpperCase()}! Once accepted by the team leader, the event will appear here automatically.`,
                    });
                    setStandaloneCode("");
                    setStandalonePhone("");
                  }
                } catch {
                  setStandaloneFeedback({ ok: false, msg: "Network error while sending join request." });
                } finally {
                  setStandaloneBusy(false);
                }
              }}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <div>
                <label className="admin-studio-label">Team Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. HP-STHP02"
                  value={standaloneCode}
                  onChange={(e) => setStandaloneCode(e.target.value.toUpperCase())}
                  className="admin-studio-input"
                  style={{ width: "100%", fontWeight: 800, letterSpacing: "0.06em" }}
                />
              </div>
              <div>
                <label className="admin-studio-label">Phone Number (Optional)</label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={standalonePhone}
                  onChange={(e) => setStandalonePhone(e.target.value)}
                  className="admin-studio-input"
                  style={{ width: "100%" }}
                />
              </div>
              <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
                <button
                  type="submit"
                  disabled={standaloneBusy || !standaloneCode.trim()}
                  style={{
                    flex: 1,
                    height: "46px",
                    borderRadius: "12px",
                    border: "none",
                    background: LOGO_GRADIENT,
                    color: "#ffffff",
                    fontSize: "14px",
                    fontWeight: 800,
                    cursor: standaloneBusy ? "wait" : "pointer",
                  }}
                >
                  {standaloneBusy ? "Sending Request..." : "Send Join Request →"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowStandaloneJoinModal(false)}
                  style={{
                    height: "46px",
                    padding: "0 18px",
                    borderRadius: "12px",
                    border: "1.5px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontSize: "13.5px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </main>
  );
}
