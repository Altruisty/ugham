"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import CustomSelect from "@/components/CustomSelect";
import AnimatedCheckbox from "@/components/AnimatedCheckbox";
import MobileMenuDropdown from "@/components/MobileMenuDropdown";
import { SequentialEventTimer, HACKPICK_PHASES, SHEPITCH_PHASES } from "@/components/RoundCountdown";
import type { RegistrationRecord } from "@/lib/db";
import type { EventEditionRecord } from "@/lib/editions";
import type { JuryCredentialRecord } from "@/lib/juries";

type EventSubTab =
  | "registrations"
  | "payments"
  | "colleges"
  | "teams"
  | "emails"
  | "juries"
  | "edition";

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

export function matchesEventSeries(
  rawEventName: string,
  seriesScope: "shepitch_chennai" | "shepitch_coimbatore" | "hackpick"
): boolean {
  const ev = (rawEventName || "").trim().toLowerCase();
  if (seriesScope === "shepitch_chennai") {
    return (
      ev === "shepitch_chennai" ||
      ev === "shepitch" ||
      ev.startsWith("shepitch_chennai_edition_")
    );
  }
  if (seriesScope === "shepitch_coimbatore") {
    return (
      ev === "shepitch_coimbatore" ||
      ev.startsWith("shepitch_coimbatore_edition_")
    );
  }
  return ev === "hackpick" || ev.startsWith("hackpick_edition_");
}

interface AdminEventWorkspaceProps {
  scope: "shepitch_chennai" | "shepitch_coimbatore" | "hackpick";
  title: string;
  subtitle: string;
  accentHex: string;
  accentGrad: string;
  registrations: RegistrationRecord[];
  editions: EventEditionRecord[];
  colleges: string[];
  collegeCredentials: any[];
  juries: JuryCredentialRecord[];
  updatingTeamId: string | null;
  resendingEmail: string | null;
  onUpdateTeamStatus: (teamId: string, updates: Record<string, any>) => Promise<void>;
  onResendSingleEmail: (registrationId: string, memberEmail: string) => Promise<void>;
  onBulkResendEventEmails: (scope: string, onlyUnsent: boolean) => Promise<void>;
  onRefreshAll: () => Promise<void>;
  onAddCollege: (name: string) => Promise<void>;
  onDeleteCollege: (name: string) => Promise<void>;
  onSaveCollegeCredential: (payload: { collegeName: string; username: string; password: string }) => Promise<void>;
  onDeleteCollegeCredential: (collegeName: string) => Promise<void>;
  onEditEdition: (ed: EventEditionRecord) => void;
  onLaunchNextEdition: (series: "shepitch_chennai" | "shepitch_coimbatore" | "hackpick") => void;
  onUpdateEditionStatus: (slug: string, status: "active" | "upcoming" | "past") => Promise<void>;
  onToggleRegistrationClosed: (slug: string, closed: boolean) => Promise<void>;
  onRefreshJuries: () => Promise<void>;
  editionStudioNode: React.ReactNode;
}

export default function AdminEventWorkspace({
  scope,
  title,
  subtitle,
  accentHex,
  accentGrad,
  registrations,
  editions,
  colleges,
  collegeCredentials,
  juries,
  updatingTeamId,
  resendingEmail,
  onUpdateTeamStatus,
  onResendSingleEmail,
  onBulkResendEventEmails,
  onRefreshAll,
  onAddCollege,
  onDeleteCollege,
  onSaveCollegeCredential,
  onDeleteCollegeCredential,
  onEditEdition,
  onLaunchNextEdition,
  onUpdateEditionStatus,
  onToggleRegistrationClosed,
  onRefreshJuries,
  editionStudioNode,
}: AdminEventWorkspaceProps) {
  const [subTab, setSubTab] = useState<EventSubTab>("registrations");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [emailStatusFilter, setEmailStatusFilter] = useState<"all" | "sent" | "pending" | "failed">("all");
  const [bulkSending, setBulkSending] = useState(false);

  // Colleges & Students List state inside event workspace
  const [collegeSubView, setCollegeSubView] = useState<"students_list" | "participating" | "credentials">("students_list");
  const [selectedStudentCollege, setSelectedStudentCollege] = useState<string | null>(null);
  const [collegeInspectorTab, setCollegeInspectorTab] = useState<"students" | "teams">("students");
  const [collegeFilterText, setCollegeFilterText] = useState("");
  const [showDropdownManager, setShowDropdownManager] = useState(false);
  const [newCollegeName, setNewCollegeName] = useState("");
  const [credCollegeSelect, setCredCollegeSelect] = useState("");
  const [credCustomCollege, setCredCustomCollege] = useState("");
  const [credUsername, setCredUsername] = useState("");
  const [credPassword, setCredPassword] = useState("UGH@2026");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [revealedPass, setRevealedPass] = useState<Record<string, boolean>>({});

  // Teams & Rounds sub-view
  const [teamsView, setTeamsView] = useState<"statuses" | "links">("statuses");
  const [teamCategoryFilter, setTeamCategoryFilter] = useState<"all" | "Regular Team" | "Women's Only Team">("all");

  // Juries login form state
  const [juryName, setJuryName] = useState("");
  const [juryEmail, setJuryEmail] = useState("");
  const [jurySpec, setJurySpec] = useState("Technical & Product Evaluation");
  const [juryUser, setJuryUser] = useState("");
  const [juryPass, setJuryPass] = useState(`JURY@${Math.floor(1000 + Math.random() * 9000)}`);
  const [savingJury, setSavingJury] = useState(false);
  const [juryMsg, setJuryMsg] = useState("");
  const [editingJuryId, setEditingJuryId] = useState<string | null>(null);

  // Editions & Launch Modal sub-view
  const [edArchiveTab, setEdArchiveTab] = useState<"active" | "past">("active");
  const [launchModalEdition, setLaunchModalEdition] = useState<EventEditionRecord | null>(null);
  const [launchRegWindow, setLaunchRegWindow] = useState("");
  const [launchCalendarDate, setLaunchCalendarDate] = useState("");
  const [launchScheduleNote, setLaunchScheduleNote] = useState("");
  const [launchWhatsappLink, setLaunchWhatsappLink] = useState("");
  const [launchTagline, setLaunchTagline] = useState("");
  const [launchSaving, setLaunchSaving] = useState(false);

  const scopedRegistrations = useMemo(
    () => registrations.filter((r) => matchesEventSeries(r.event_name, scope)),
    [registrations, scope]
  );

  const realScopedRegistrations = useMemo(
    () => scopedRegistrations.filter((r) => !r.id.startsWith("UGH-TEST-")),
    [scopedRegistrations]
  );

  const scopedEditions = useMemo(
    () =>
      editions.filter(
        (ed) =>
          ed.series === scope ||
          matchesEventSeries(ed.slug, scope)
      ),
    [editions, scope]
  );

  const currentPrimaryEdition = useMemo(() => {
    const sorted = [...scopedEditions].sort((a, b) => (b.editionNumber || 0) - (a.editionNumber || 0));
    return (
      sorted.find((e) => e.status === "active") ||
      sorted.find((e) => e.status === "draft" || e.status === "upcoming") ||
      sorted[0] ||
      null
    );
  }, [scopedEditions]);

  const workspaceDisplayTitle = currentPrimaryEdition?.title || title;
  const brandLabel = scope === "hackpick" ? "HackPick" : "ShePitch";
  const editionSubLabel = workspaceDisplayTitle
    .replace(new RegExp(`^${brandLabel}\\s*`, "i"), "")
    .trim() || (scope === "shepitch_coimbatore" ? "Coimbatore Edition" : "Chennai Edition");
  const softTint = scope === "hackpick" ? "rgba(37, 99, 235, 0.08)" : "rgba(192, 38, 211, 0.08)";
  const softBorder = scope === "hackpick" ? "rgba(37, 99, 235, 0.25)" : "rgba(192, 38, 211, 0.25)";

  const openLaunchChecklist = (ed: EventEditionRecord) => {
    setLaunchModalEdition(ed);
    setLaunchRegWindow(ed.metadata?.registrationWindow || "Registration Opens: To be announced • Registration Closes: To be announced");
    setLaunchCalendarDate(ed.metadata?.calendarDate || "To be announced");
    setLaunchScheduleNote(ed.scheduleNote || "");
    setLaunchWhatsappLink(ed.whatsappLink || "");
    setLaunchTagline(ed.tagline || "");
  };

  const handleConfirmLaunchEdition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!launchModalEdition) return;
    setLaunchSaving(true);
    try {
      const updatedRecord: EventEditionRecord = {
        ...launchModalEdition,
        status: "active",
        registrationClosed: false,
        tagline: launchTagline.trim() || launchModalEdition.tagline,
        scheduleNote: launchScheduleNote.trim() || launchModalEdition.scheduleNote || "Registrations Open",
        whatsappLink: launchWhatsappLink.trim() || launchModalEdition.whatsappLink,
        metadata: {
          ...(launchModalEdition.metadata || {}),
          registrationWindow: launchRegWindow.trim() || launchModalEdition.metadata?.registrationWindow,
          calendarDate: launchCalendarDate.trim() || launchModalEdition.metadata?.calendarDate,
        },
      };
      const res = await fetch("/api/events/editions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedRecord),
      });
      if (res.ok) {
        setLaunchModalEdition(null);
        await onRefreshAll();
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d.error || "Failed to launch edition");
      }
    } finally {
      setLaunchSaving(false);
    }
  };

  const scopedJuries = useMemo(
    () => juries.filter((j) => matchesEventSeries(j.eventSlug, scope)),
    [juries, scope]
  );

  const totalRevenue = useMemo(
    () => scopedRegistrations.reduce((s, r) => s + (r.amount_paid || 0), 0),
    [scopedRegistrations]
  );

  const totalStudents = useMemo(
    () => scopedRegistrations.reduce((s, r) => s + (r.team_size || 0), 0),
    [scopedRegistrations]
  );

  const participatingColleges = useMemo(() => {
    const map = new Map<string, { name: string; teams: RegistrationRecord[]; students: number; revenue: number }>();
    scopedRegistrations.forEach((r) => {
      const cname = (r.college_name || "").trim();
      if (!cname) return;
      const k = cname.toLowerCase();
      if (!map.has(k)) {
        map.set(k, { name: cname, teams: [], students: 0, revenue: 0 });
      }
      const entry = map.get(k)!;
      entry.teams.push(r);
      entry.students += r.team_size || 0;
      entry.revenue += r.amount_paid || 0;
    });
    return Array.from(map.values()).sort((a, b) => b.teams.length - a.teams.length);
  }, [scopedRegistrations]);

  const scopedEmails = useMemo(() => {
    return realScopedRegistrations.flatMap((reg) =>
      (reg.members || []).map((m) => ({
        registrationId: reg.id,
        memberName: m.name,
        memberEmail: m.email,
        role: m.role || "Member",
        teamName: reg.team_name,
        track: reg.track,
        status: reg.email_status || "sent",
        createdAt: reg.created_at,
      }))
    );
  }, [realScopedRegistrations]);

  const sentEmailCount = scopedEmails.filter((e) => e.status === "sent").length;
  const pendingEmailCount = scopedEmails.filter((e) => e.status === "pending" || e.status === "sending").length;
  const failedEmailCount = scopedEmails.filter((e) => e.status === "failed").length;
  const unsentEmailCount = pendingEmailCount + failedEmailCount;

  const q = searchQuery.trim().toLowerCase();
  const filteredRegs = scopedRegistrations.filter((r) => {
    if (teamCategoryFilter !== "all" && scope === "hackpick") {
      const cat = r.team_category || "Regular Team";
      if (cat !== teamCategoryFilter) return false;
    }
    if (!q) return true;
    return (
      r.id.toLowerCase().includes(q) ||
      r.team_name.toLowerCase().includes(q) ||
      r.leader_name.toLowerCase().includes(q) ||
      r.leader_email.toLowerCase().includes(q) ||
      r.college_name.toLowerCase().includes(q) ||
      r.domain.toLowerCase().includes(q) ||
      (r.team_code || "").toLowerCase().includes(q) ||
      (r.checkin_id || "").toLowerCase().includes(q) ||
      (r.payment_id || "").toLowerCase().includes(q)
    );
  });

  const filteredEmails = scopedEmails.filter((e) => {
    const matchStatus =
      emailStatusFilter === "all" ||
      (emailStatusFilter === "sent" && e.status === "sent") ||
      (emailStatusFilter === "pending" && (e.status === "pending" || e.status === "sending")) ||
      (emailStatusFilter === "failed" && e.status === "failed");
    if (!matchStatus) return false;
    if (!q) return true;
    return (
      e.memberName.toLowerCase().includes(q) ||
      e.memberEmail.toLowerCase().includes(q) ||
      e.teamName.toLowerCase().includes(q)
    );
  });

  const handleSaveJurySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!juryName.trim() || !juryUser.trim() || !juryPass.trim()) return;
    setSavingJury(true);
    setJuryMsg("");
    try {
      const res = await fetch("/api/admin/juries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingJuryId || undefined,
          eventSlug: scope,
          name: juryName.trim(),
          email: juryEmail.trim(),
          specialization: jurySpec.trim(),
          username: juryUser.trim().toLowerCase(),
          password: juryPass.trim(),
          status: "active",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed saving jury credential.");
      setJuryMsg(editingJuryId ? `Updated Jury login "${juryUser.trim()}"` : `Created Jury login "${juryUser.trim()}"`);
      setEditingJuryId(null);
      setJuryName("");
      setJuryEmail("");
      setJuryUser("");
      setJuryPass(`JURY@${Math.floor(1000 + Math.random() * 9000)}`);
      await onRefreshJuries();
    } catch (err: any) {
      setJuryMsg(err.message || "Error saving jury login.");
    } finally {
      setSavingJury(false);
    }
  };

  const handleToggleJury = async (j: JuryCredentialRecord) => {
    const nextStatus = j.status === "active" ? "disabled" : "active";
    await fetch("/api/admin/juries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: j.id, status: nextStatus }),
    });
    await onRefreshJuries();
  };

  const handleDeleteJury = async (j: JuryCredentialRecord) => {
    if (!confirm(`Delete Jury login "${j.username}"?`)) return;
    await fetch(`/api/admin/juries?id=${encodeURIComponent(j.id)}`, { method: "DELETE" });
    await onRefreshJuries();
  };

  const handleExportScopedExcel = (kind: "registrations" | "payments" | "colleges") => {
    const wb = XLSX.utils.book_new();
    if (kind === "colleges") {
      const rows = participatingColleges.map((c, idx) => ({
        "S.No": idx + 1,
        College: c.name,
        "Registered Teams": c.teams.length,
        Students: c.students,
        "Revenue (INR)": c.revenue,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Colleges");
    } else if (kind === "payments") {
      const rows = scopedRegistrations.map((r, idx) => ({
        "S.No": idx + 1,
        "Payment ID": r.payment_id,
        Team: r.team_name,
        Leader: r.leader_name,
        College: r.college_name,
        "Amount Paid": r.amount_paid,
        Date: new Date(r.created_at).toLocaleString(),
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Payments");
    } else {
      const rows = scopedRegistrations.map((r, idx) => ({
        "S.No": idx + 1,
        "Reg ID": r.id,
        Team: r.team_name,
        Domain: r.domain,
        Track: r.track || "-",
        College: r.college_name,
        Leader: r.leader_name,
        Email: r.leader_email,
        Mobile: r.mobile,
        Size: r.team_size,
        Paid: r.amount_paid,
        Status: r.round_status || "Round 1",
        "Email Status": r.email_status || "sent",
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Registrations");
    }
    XLSX.writeFile(wb, `Ugham_${scope}_${kind}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const NAV_ITEMS: Array<{ id: EventSubTab; label: string; badge?: string | number }> = [
    { id: "registrations", label: "Registrations", badge: scopedRegistrations.length },
    { id: "payments", label: "Payments", badge: `₹${totalRevenue}` },
    { id: "colleges", label: "Colleges", badge: participatingColleges.length },
    { id: "teams", label: "Teams & Rounds", badge: scopedRegistrations.length },
    { id: "emails", label: "Emails Sent", badge: `${sentEmailCount}/${scopedEmails.length}` },
    { id: "juries", label: "Juries Logins", badge: scopedJuries.length },
    { id: "edition", label: "Event Edition", badge: scopedEditions.length },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Mobile Event Section Dropdown at the very top (no other events/menus) */}
      <MobileMenuDropdown
        options={NAV_ITEMS}
        value={subTab}
        onChange={(val) => setSubTab(val as EventSubTab)}
        label={`${brandLabel} Management Section`}
      />

      {/* Event Hero Summary Banner */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "22px",
          border: "1.5px solid #e2e8f0",
          padding: "22px 24px",
          boxShadow: "0 4px 20px rgba(15, 23, 42, 0.03)",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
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
                background: accentGrad,
                color: "#ffffff",
                marginBottom: "6px",
              }}
            >
              EVENT MANAGEMENT WORKSPACE
            </span>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "24px", fontWeight: 900, margin: 0, color: "#0f172a", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", lineHeight: 1.15 }}>
              <span>{brandLabel}</span>
              {currentPrimaryEdition && (
                <span
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 800,
                    padding: "3px 10px",
                    borderRadius: "999px",
                    textTransform: "uppercase",
                    background:
                      currentPrimaryEdition.status === "active"
                        ? "rgba(16, 185, 129, 0.12)"
                        : currentPrimaryEdition.status === "draft"
                        ? "rgba(245, 158, 11, 0.14)"
                        : softTint,
                    color:
                      currentPrimaryEdition.status === "active"
                        ? "#059669"
                        : currentPrimaryEdition.status === "draft"
                        ? "#b45309"
                        : accentHex,
                    border:
                      currentPrimaryEdition.status === "active"
                        ? "1px solid rgba(16, 185, 129, 0.35)"
                        : currentPrimaryEdition.status === "draft"
                        ? "1px solid rgba(245, 158, 11, 0.35)"
                        : `1px solid ${softBorder}`,
                  }}
                >
                  {currentPrimaryEdition.status === "draft"
                    ? "Draft • Not Live on Events Hub"
                    : currentPrimaryEdition.status === "active"
                    ? "Live on Events Hub"
                    : currentPrimaryEdition.status}
                </span>
              )}
            </h2>
            <div style={{ fontSize: "13.5px", fontWeight: 800, color: accentHex, marginTop: "3px" }}>
              {editionSubLabel}
            </div>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748b" }}>{subtitle}</p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            {currentPrimaryEdition && (
              <button
                type="button"
                className="admin-studio-btn"
                style={{
                  background: accentGrad,
                  borderColor: "transparent",
                  color: "#ffffff",
                  padding: "13px 24px",
                  fontSize: "14.5px",
                  fontWeight: 800,
                  borderRadius: "12px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: scope === "hackpick"
                    ? "0 8px 20px rgba(37, 99, 235, 0.25)"
                    : "0 8px 20px rgba(147, 51, 234, 0.25)",
                }}
                onClick={() => onEditEdition(currentPrimaryEdition)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
                <span>Edit Event Details</span>
              </button>
            )}
            {currentPrimaryEdition && currentPrimaryEdition.status === "draft" && (
              <button
                type="button"
                className="admin-studio-btn"
                style={{
                  background: accentGrad,
                  borderColor: "transparent",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
                onClick={() => openLaunchChecklist(currentPrimaryEdition)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14"></path>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
                <span>Launch Event to Hub</span>
              </button>
            )}
            <button
              type="button"
              className="admin-studio-btn"
              style={{
                borderColor: softBorder,
                color: accentHex,
                background: softTint,
                padding: "12px 18px",
                fontWeight: 700,
              }}
              onClick={() => {
                setSubTab("edition");
                onLaunchNextEdition(scope);
              }}
            >
              + Launch Next Edition
            </button>
          </div>
        </div>

        {/* Big Live Sequential Round Timer at Top */}
        <SequentialEventTimer
          phases={scope === "hackpick" ? HACKPICK_PHASES : SHEPITCH_PHASES}
          size="lg"
          accentColor={accentHex}
        />

        {/* Unlaunched Draft Banner (ShePitch before Admin launches) */}
        {currentPrimaryEdition && currentPrimaryEdition.status === "draft" && (
          <div
            style={{
              padding: "14px 16px",
              borderRadius: "14px",
              background: softTint,
              border: `1.5px solid ${softBorder}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ fontSize: "13px", color: "#0f172a", lineHeight: 1.5 }}>
              <strong style={{ color: accentHex, display: "block" }}>
                {currentPrimaryEdition.title} is currently in Draft (hidden from Events Hub).
              </strong>
              <span>
                Review/fill any pending schedule dates, registration window, or links, then click{" "}
                <strong>Launch Event</strong> to publish it live to students.
              </span>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="admin-studio-btn sm"
                style={{ borderColor: softBorder, color: accentHex, background: "#ffffff" }}
                onClick={() => {
                  setSubTab("edition");
                  onEditEdition(currentPrimaryEdition);
                }}
              >
                ✎ Edit Full Details
              </button>
              <button
                type="button"
                className="admin-studio-btn sm"
                style={{
                  background: accentGrad,
                  borderColor: "transparent",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
                onClick={() => openLaunchChecklist(currentPrimaryEdition)}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14"></path>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
                <span>Review Missing Details &amp; Launch</span>
              </button>
            </div>
          </div>
        )}

        {/* 4 Summary Metrics */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px" }}>
          <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>Registrations</span>
            <div style={{ fontSize: "22px", fontWeight: 900, color: "#0f172a", marginTop: "3px" }}>
              {scopedRegistrations.length} <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>({totalStudents} students)</span>
            </div>
          </div>
          <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>Payments</span>
            <div style={{ fontSize: "22px", fontWeight: 900, color: "#059669", marginTop: "3px" }}>₹{totalRevenue}</div>
          </div>
          <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>Colleges</span>
            <div style={{ fontSize: "22px", fontWeight: 900, color: accentHex, marginTop: "3px" }}>{participatingColleges.length}</div>
          </div>
          <div style={{ padding: "14px 16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>Juries Active</span>
            <div style={{ fontSize: "22px", fontWeight: 900, color: "#0f172a", marginTop: "3px" }}>
              {scopedJuries.filter((j) => j.status === "active").length} / {scopedJuries.length}
            </div>
          </div>
        </div>

        {/* Desktop Inline Section Sub-Tabs (Mobile Dropdown positioned at top) */}
        <div className="ugham-desktop-menu-tabs hide-scrollbar" style={{ gap: "8px", flexWrap: "wrap", paddingTop: "4px" }}>
          {NAV_ITEMS.map((item) => {
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className="glacier-btn"
                style={{
                  padding: "9px 14px",
                  borderRadius: "11px",
                  border: active ? "1.5px solid transparent" : "1.5px solid #e2e8f0",
                  background: active ? accentGrad : "#f8fafc",
                  color: active ? "#ffffff" : "#334155",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  cursor: "pointer",
                }}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      padding: "2px 7px",
                      borderRadius: "999px",
                      background: active ? "rgba(255,255,255,0.22)" : "#e2e8f0",
                      color: active ? "#ffffff" : "#475569",
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Event Edition Studio when Editing/Launching from inside this Event */}
      {editionStudioNode}

      {/* ── SUB-TAB 1: REGISTRATIONS ── */}
      {subTab === "registrations" && (
        <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", flex: "1 1 320px" }}>
              <input
                type="text"
                className="admin-studio-input"
                placeholder={`Search squads, colleges, check-in IDs in ${title}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ maxWidth: "320px" }}
              />
              {scope === "hackpick" && (
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {(["all", "Regular Team", "Women's Only Team"] as const).map((catOpt) => {
                    const active = teamCategoryFilter === catOpt;
                    const isWomen = catOpt === "Women's Only Team";
                    const isReg = catOpt === "Regular Team";
                    return (
                      <button
                        key={catOpt}
                        type="button"
                        onClick={() => setTeamCategoryFilter(catOpt)}
                        className="admin-studio-btn sm"
                        style={
                          active
                            ? {
                                background: isWomen ? "#EC4899" : isReg ? "#2563EB" : accentGrad,
                                borderColor: "transparent",
                                color: "#ffffff",
                              }
                            : undefined
                        }
                      >
                        {catOpt === "all" ? "All Categories" : catOpt}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" className="admin-studio-btn" onClick={() => handleExportScopedExcel("registrations")}>
                Export Registrations (.xlsx)
              </button>
            </div>
          </div>

          {filteredRegs.length === 0 ? (
            <div style={{ padding: "42px 20px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "14px" }}>
              No squad registrations recorded for {title} yet.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {filteredRegs.map((reg) => {
                const isOpen = expandedTeamId === reg.id;
                const isHp = scope === "hackpick";
                const isWomen = reg.team_category === "Women's Only Team";
                const rowBg = isHp ? (isWomen ? "#fdf2f8" : "#eff6ff") : "#f8fafc";
                const rowBorder = isHp ? (isWomen ? "#f9a8d4" : "#93c5fd") : "#e2e8f0";
                const catColor = isWomen ? "#be185d" : "#1d4ed8";
                return (
                  <div key={reg.id} style={{ borderRadius: "16px", border: `1.5px solid ${rowBorder}`, background: rowBg, padding: "16px 18px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <strong style={{ fontSize: "16px", color: "#0f172a" }}>{reg.team_name}</strong>
                          <code style={{ fontSize: "11px", color: isHp ? catColor : accentHex, background: "#ffffff", border: `1px solid ${rowBorder}`, padding: "2px 7px", borderRadius: "6px" }}>{reg.id}</code>
                          {isHp && (
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 800,
                                padding: "2px 9px",
                                borderRadius: "999px",
                                background: isWomen ? "#EC4899" : "#2563EB",
                                color: "#ffffff",
                              }}
                            >
                              {reg.team_category || "Regular Team"}
                            </span>
                          )}
                          {reg.team_code && (
                            <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "6px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#334155" }}>
                              Code: {reg.team_code}
                            </span>
                          )}
                          <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "999px", background: reg.email_status === "sent" ? "#f3e8ff" : "#fef2f2", color: reg.email_status === "sent" ? "#7C3AED" : "#dc2626" }}>
                            Email: {(reg.email_status || "sent").toUpperCase()}
                          </span>
                        </div>
                        <div style={{ fontSize: "12.5px", color: "#475569", marginTop: "4px" }}>
                          {reg.college_name} • Leader: <strong>{reg.leader_name}</strong> ({reg.leader_email}) • {reg.team_size} Members • <strong>₹{reg.amount_paid}</strong>
                        </div>
                      </div>
                      <button type="button" onClick={() => setExpandedTeamId(isOpen ? null : reg.id)} className="admin-studio-btn sm">
                        {isOpen ? "Hide Details ▲" : "Inspect Squad ▾"}
                      </button>
                    </div>

                    {isOpen && (
                      <div style={{ marginTop: "14px", paddingTop: "14px", borderTop: "1px solid #cbd5e1", display: "flex", flexDirection: "column", gap: "12px" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px" }}>
                          {(reg.members || []).map((m, idx) => (
                            <div key={idx} style={{ background: "#ffffff", padding: "10px 12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                              <div style={{ fontSize: "10.5px", fontWeight: 800, color: accentHex }}>{m.role || "Member"}</div>
                              <strong style={{ fontSize: "13px", color: "#0f172a" }}>{m.name}</strong>
                              <div style={{ fontSize: "12px", color: "#64748b" }}>{m.email}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── SUB-TAB 2: PAYMENTS ── */}
      {subTab === "payments" && (
        <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ padding: "10px 16px", borderRadius: "12px", background: "#ecfdf5", border: "1px solid #a7f3d0" }}>
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#047857", display: "block" }}>EVENT REVENUE</span>
                <strong style={{ fontSize: "20px", color: "#065f46" }}>₹{totalRevenue}</strong>
              </div>
              <input
                type="text"
                className="admin-studio-input"
                placeholder="Search payment ID, team, college..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: "260px" }}
              />
            </div>
            <button type="button" className="admin-studio-btn" onClick={() => handleExportScopedExcel("payments")}>
              Export Payments (.xlsx)
            </button>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: "680px", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1.5px solid #e2e8f0", color: "#64748b", fontSize: "11px", fontWeight: 800, textTransform: "uppercase" }}>
                  <th style={{ padding: "12px 14px" }}>Payment Ref</th>
                  <th style={{ padding: "12px 14px" }}>Squad &amp; College</th>
                  <th style={{ padding: "12px 14px" }}>Team Size</th>
                  <th style={{ padding: "12px 14px" }}>Amount</th>
                  <th style={{ padding: "12px 14px" }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredRegs.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>No payments recorded for this event.</td>
                  </tr>
                ) : (
                  filteredRegs.map((r) => (
                    <tr key={r.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px" }}><code>{r.payment_id || r.id}</code></td>
                      <td style={{ padding: "12px 14px" }}>
                        <strong style={{ color: "#0f172a" }}>{r.team_name}</strong>
                        <div style={{ fontSize: "11.5px", color: "#64748b" }}>{r.college_name}</div>
                      </td>
                      <td style={{ padding: "12px 14px" }}>{r.team_size} Members</td>
                      <td style={{ padding: "12px 14px", fontWeight: 800, color: "#059669" }}>₹{r.amount_paid}</td>
                      <td style={{ padding: "12px 14px", color: "#64748b" }}>{new Date(r.created_at).toLocaleDateString("en-IN")}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── SUB-TAB 3: COLLEGES & STUDENTS LIST (COLLEGE -> STUDENTS | TEAMS) ── */}
      {subTab === "colleges" && (
        <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {[
                { id: "students_list" as const, label: `Students List (${participatingColleges.length})` },
                { id: "participating" as const, label: `Event Colleges (${participatingColleges.length})` },
                { id: "credentials" as const, label: `College Logins (${collegeCredentials.length})` },
              ].map((t) => {
                const isActive = collegeSubView === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setCollegeSubView(t.id);
                      if (t.id !== "students_list") setSelectedStudentCollege(null);
                    }}
                    className="admin-studio-btn sm"
                    style={
                      isActive
                        ? { background: accentGrad, borderColor: "transparent", color: "#ffffff" }
                        : undefined
                    }
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <Link href="/college-login" target="_blank" className="admin-studio-btn sm">
                /college-login ↗
              </Link>
              <button type="button" className="admin-studio-btn sm" onClick={() => handleExportScopedExcel("colleges")}>
                Export Colleges (.xlsx)
              </button>
            </div>
          </div>

          {collegeSubView === "students_list" && (() => {
            const qCol = collegeFilterText.trim().toLowerCase();
            const matchedColleges = participatingColleges.filter((c) =>
              !qCol || c.name.toLowerCase().includes(qCol)
            );
            const activeColObj = selectedStudentCollege
              ? participatingColleges.find((c) => c.name === selectedStudentCollege) || null
              : null;

            if (activeColObj) {
              const allStudentsInCol = activeColObj.teams.flatMap((team) => {
                const rawMembers = Array.isArray(team.members) && team.members.length > 0
                  ? team.members
                  : [{ name: team.leader_name, email: team.leader_email, role: "Leader" }];
                return rawMembers.map((m, idx) => ({
                  studentName: m.name,
                  studentEmail: m.email,
                  role: m.role || (idx === 0 ? "Leader" : "Member"),
                  mobile: idx === 0 || (m.role || "").toLowerCase() === "leader" ? team.mobile : "—",
                  teamId: team.id,
                  teamName: team.team_name,
                  domain: team.domain,
                  track: team.track,
                  roundStatus: team.round_status || "Round 1",
                }));
              });

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div
                    style={{
                      padding: "16px 18px",
                      borderRadius: "16px",
                      background: softTint,
                      border: `1.5px solid ${softBorder}`,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedStudentCollege(null)}
                        className="admin-studio-btn sm"
                        style={{ marginBottom: "8px", background: "#ffffff", color: accentHex, borderColor: softBorder }}
                      >
                        ← Back to All Colleges
                      </button>
                      <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "19px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                        {activeColObj.name}
                      </h3>
                      <div style={{ fontSize: "12.5px", color: "#475569", marginTop: "3px" }}>
                        {allStudentsInCol.length} Registered Students • {activeColObj.teams.length} Squads • Total Contribution:{" "}
                        <strong style={{ color: "#059669" }}>₹{activeColObj.revenue}</strong>
                      </div>
                    </div>

                    {/* Two Menus: Students & Teams */}
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => setCollegeInspectorTab("students")}
                        className="admin-studio-btn sm"
                        style={
                          collegeInspectorTab === "students"
                            ? { background: accentGrad, borderColor: "transparent", color: "#ffffff" }
                            : { background: "#ffffff" }
                        }
                      >
                        Students ({allStudentsInCol.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCollegeInspectorTab("teams")}
                        className="admin-studio-btn sm"
                        style={
                          collegeInspectorTab === "teams"
                            ? { background: accentGrad, borderColor: "transparent", color: "#ffffff" }
                            : { background: "#ffffff" }
                        }
                      >
                        Teams ({activeColObj.teams.length})
                      </button>
                    </div>
                  </div>

                  {collegeInspectorTab === "students" ? (
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", minWidth: "660px", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                        <thead>
                          <tr style={{ background: "#f8fafc", borderBottom: "1.5px solid #e2e8f0", color: "#64748b", fontSize: "11px", fontWeight: 800, textTransform: "uppercase" }}>
                            <th style={{ padding: "12px 14px" }}>Student Name</th>
                            <th style={{ padding: "12px 14px" }}>Email &amp; Phone</th>
                            <th style={{ padding: "12px 14px" }}>Team &amp; Role</th>
                            <th style={{ padding: "12px 14px" }}>Track / Domain</th>
                            <th style={{ padding: "12px 14px" }}>Round Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {allStudentsInCol.map((stu, sIdx) => (
                            <tr key={`${stu.teamId}-${stu.studentEmail}-${sIdx}`} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "12px 14px" }}>
                                <strong style={{ color: "#0f172a" }}>{stu.studentName}</strong>
                              </td>
                              <td style={{ padding: "12px 14px" }}>
                                <div style={{ color: "#334155", fontSize: "12.5px" }}>{stu.studentEmail}</div>
                                {stu.mobile !== "—" && (
                                  <div style={{ color: "#64748b", fontSize: "11.5px" }}>{stu.mobile}</div>
                                )}
                              </td>
                              <td style={{ padding: "12px 14px" }}>
                                <div style={{ fontWeight: 700, color: "#0f172a" }}>{stu.teamName}</div>
                                <span
                                  style={{
                                    display: "inline-block",
                                    marginTop: "2px",
                                    fontSize: "10.5px",
                                    fontWeight: 800,
                                    padding: "2px 8px",
                                    borderRadius: "999px",
                                    background: stu.role.toLowerCase() === "leader" ? softTint : "#f1f5f9",
                                    color: stu.role.toLowerCase() === "leader" ? accentHex : "#475569",
                                  }}
                                >
                                  {stu.role}
                                </span>
                              </td>
                              <td style={{ padding: "12px 14px" }}>
                                <div style={{ fontWeight: 600, color: "#0f172a" }}>{stu.domain}</div>
                                {stu.track && <div style={{ fontSize: "11.5px", color: "#64748b" }}>{stu.track}</div>}
                              </td>
                              <td style={{ padding: "12px 14px" }}>
                                <span style={{ fontSize: "11.5px", fontWeight: 700, color: accentHex }}>
                                  {stu.roundStatus}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                      {activeColObj.teams.map((tm) => {
                        const members = Array.isArray(tm.members) && tm.members.length > 0
                          ? tm.members
                          : [{ name: tm.leader_name, email: tm.leader_email, role: "Leader" }];
                        return (
                          <div
                            key={tm.id}
                            style={{
                              padding: "18px",
                              borderRadius: "16px",
                              background: "#f8fafc",
                              border: "1.5px solid #e2e8f0",
                              display: "flex",
                              flexDirection: "column",
                              gap: "12px",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
                              <div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                                  <strong style={{ fontSize: "16px", color: "#0f172a" }}>{tm.team_name}</strong>
                                  <code style={{ fontSize: "11px", fontWeight: 800, color: accentHex, background: "#ffffff", border: `1px solid ${softBorder}`, padding: "2px 8px", borderRadius: "6px" }}>
                                    {tm.id}
                                  </code>
                                  <span style={{ fontSize: "11px", fontWeight: 800, padding: "2px 8px", borderRadius: "999px", background: "#ecfdf5", color: "#059669" }}>
                                    ₹{tm.amount_paid} Paid
                                  </span>
                                </div>
                                <div style={{ fontSize: "12.5px", color: "#475569", marginTop: "4px" }}>
                                  Domain: <strong>{tm.domain}</strong>
                                  {tm.track ? ` • Track: ${tm.track}` : ""} • Contact: {tm.mobile}
                                </div>
                              </div>
                              <span
                                style={{
                                  fontSize: "11.5px",
                                  fontWeight: 800,
                                  padding: "4px 10px",
                                  borderRadius: "8px",
                                  background: softTint,
                                  color: accentHex,
                                }}
                              >
                                {tm.round_status || "Round 1"}
                              </span>
                            </div>

                            <div>
                              <div style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>
                                Students in Team ({members.length})
                              </div>
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                                {members.map((mem, mIdx) => (
                                  <div
                                    key={`${tm.id}-${mem.email}-${mIdx}`}
                                    style={{
                                      padding: "10px 12px",
                                      borderRadius: "10px",
                                      background: "#ffffff",
                                      border: "1px solid #e2e8f0",
                                    }}
                                  >
                                    <div style={{ fontSize: "10.5px", fontWeight: 800, color: accentHex, textTransform: "uppercase" }}>
                                      {mem.role || (mIdx === 0 ? "Leader" : "Member")}
                                    </div>
                                    <strong style={{ fontSize: "13.5px", color: "#0f172a", display: "block" }}>
                                      {mem.name}
                                    </strong>
                                    <span style={{ fontSize: "12px", color: "#64748b", wordBreak: "break-all" }}>
                                      {mem.email}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <p style={{ margin: 0, fontSize: "13px", color: "#475569" }}>
                    Select any institution below to open its dedicated <strong>Students</strong> &amp; <strong>Teams</strong> breakdown.
                  </p>
                  <input
                    type="text"
                    className="admin-studio-input"
                    placeholder="Filter colleges..."
                    value={collegeFilterText}
                    onChange={(e) => setCollegeFilterText(e.target.value)}
                    style={{ maxWidth: "260px" }}
                  />
                </div>

                {matchedColleges.length === 0 ? (
                  <div style={{ padding: "36px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "14px" }}>
                    No participating colleges found for {workspaceDisplayTitle} yet.
                  </div>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" }}>
                    {matchedColleges.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => {
                          setSelectedStudentCollege(c.name);
                          setCollegeInspectorTab("students");
                        }}
                        style={{
                          textAlign: "left",
                          padding: "16px 18px",
                          borderRadius: "16px",
                          background: "#f8fafc",
                          border: `1.5px solid ${softBorder}`,
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                          cursor: "pointer",
                          transition: "transform 0.16s ease, box-shadow 0.16s ease",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", width: "100%" }}>
                          <strong style={{ fontSize: "14.5px", color: "#0f172a", lineHeight: 1.35 }}>{c.name}</strong>
                          <span style={{ fontSize: "12px", fontWeight: 800, color: accentHex, flexShrink: 0 }}>View →</span>
                        </div>
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", fontSize: "12px" }}>
                          <span style={{ padding: "3px 9px", borderRadius: "999px", background: softTint, color: accentHex, fontWeight: 800 }}>
                            {c.students} Students
                          </span>
                          <span style={{ padding: "3px 9px", borderRadius: "999px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#334155", fontWeight: 700 }}>
                            {c.teams.length} Teams
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {collegeSubView === "participating" && (
            participatingColleges.length === 0 ? (
              <div style={{ padding: "36px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "14px" }}>
                No participating colleges recorded under {title} yet.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" }}>
                {participatingColleges.map((c) => {
                  const hasCred = collegeCredentials.some((cc) => cc.collegeName.toLowerCase() === c.name.toLowerCase());
                  return (
                    <div key={c.name} style={{ padding: "16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "8px" }}>
                      <strong style={{ fontSize: "14.5px", color: "#0f172a" }}>{c.name}</strong>
                      <div style={{ fontSize: "12.5px", color: "#475569" }}>
                        {c.teams.length} Teams • {c.students} Students • <strong style={{ color: "#059669" }}>₹{c.revenue}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCollegeSubView("credentials");
                          setCredCollegeSelect(c.name);
                          const slug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 18) || "college";
                          const ex = collegeCredentials.find((cc) => cc.collegeName.toLowerCase() === c.name.toLowerCase());
                          setCredUsername(ex?.username || slug);
                          setCredPassword(ex?.password || "UGH@2026");
                        }}
                        className="admin-studio-btn sm"
                        style={{ alignSelf: "flex-start" }}
                      >
                        {hasCred ? "Manage Login Credentials" : "+ Assign College Login"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {collegeSubView === "credentials" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const colName = credCollegeSelect === "__custom__" ? credCustomCollege.trim() : credCollegeSelect.trim();
                  if (!colName || !credUsername.trim() || !credPassword.trim()) return;
                  await onSaveCollegeCredential({
                    collegeName: colName,
                    username: credUsername.trim(),
                    password: credPassword.trim(),
                  });
                  setCredCustomCollege("");
                }}
                style={{ padding: "18px", borderRadius: "16px", background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "14px" }}
              >
                <div className="admin-studio-grid-3">
                  <div>
                    <label className="admin-studio-label">College *</label>
                    <CustomSelect
                      compact
                      searchable
                      placeholder="Select institution..."
                      value={credCollegeSelect}
                      options={[
                        ...Array.from(new Set([...participatingColleges.map((p) => p.name), ...colleges])).map((n) => ({ value: n, label: n })),
                        { value: "__custom__", label: "+ Enter Custom College..." },
                      ]}
                      onChange={(val) => {
                        setCredCollegeSelect(val);
                        if (val && val !== "__custom__") {
                          const ex = collegeCredentials.find((cc) => cc.collegeName.toLowerCase() === val.toLowerCase());
                          setCredUsername(ex?.username || val.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 18));
                          setCredPassword(ex?.password || "UGH@2026");
                        }
                      }}
                    />
                  </div>
                  {credCollegeSelect === "__custom__" && (
                    <div>
                      <label className="admin-studio-label">Custom College Name *</label>
                      <input type="text" required className="admin-studio-input" value={credCustomCollege} onChange={(e) => setCredCustomCollege(e.target.value)} />
                    </div>
                  )}
                  <div>
                    <label className="admin-studio-label">Username *</label>
                    <input type="text" required className="admin-studio-input" value={credUsername} onChange={(e) => setCredUsername(e.target.value)} />
                  </div>
                  <div>
                    <label className="admin-studio-label">Password *</label>
                    <input type="text" required className="admin-studio-input" value={credPassword} onChange={(e) => setCredPassword(e.target.value)} />
                  </div>
                </div>
                <button type="submit" className="admin-studio-btn" style={{ alignSelf: "flex-start", background: accentGrad, borderColor: "transparent", color: "#ffffff" }}>
                  Save College Portal Login
                </button>
              </form>

              {/* Optional College Directory Utilities */}
              <div style={{ borderTop: "1px dashed #cbd5e1", paddingTop: "12px" }}>
                <button
                  type="button"
                  onClick={() => setShowDropdownManager((p) => !p)}
                  className="admin-studio-btn sm"
                >
                  {showDropdownManager ? "Hide College List Editor ▲" : `Manage Registered College Suggestions (${colleges.length}) ▾`}
                </button>
                {showDropdownManager && (
                  <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "12px" }}>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!newCollegeName.trim()) return;
                        await onAddCollege(newCollegeName.trim());
                        setNewCollegeName("");
                      }}
                      style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}
                    >
                      <input
                        type="text"
                        className="admin-studio-input"
                        placeholder="Add college to directory suggestions..."
                        value={newCollegeName}
                        onChange={(e) => setNewCollegeName(e.target.value)}
                        style={{ flex: 1, minWidth: "220px" }}
                      />
                      <button type="submit" className="admin-studio-btn" style={{ background: accentGrad, borderColor: "transparent", color: "#ffffff" }}>
                        + Add College
                      </button>
                    </form>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", maxHeight: "200px", overflowY: "auto" }}>
                      {colleges.map((c) => (
                        <span key={c} style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "6px 12px", borderRadius: "999px", background: "#f8fafc", border: "1px solid #cbd5e1", fontSize: "12.5px" }}>
                          <span>{c}</span>
                          <button type="button" onClick={() => onDeleteCollege(c)} style={{ background: "none", border: "none", color: "#dc2626", fontWeight: 800, cursor: "pointer" }}>×</button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: "620px", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b", fontSize: "11px", fontWeight: 800 }}>
                      <th style={{ padding: "11px 14px" }}>College</th>
                      <th style={{ padding: "11px 14px" }}>Username</th>
                      <th style={{ padding: "11px 14px" }}>Password</th>
                      <th style={{ padding: "11px 14px", textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {collegeCredentials.map((cred) => {
                      const shown = !!revealedPass[cred.collegeName];
                      return (
                        <tr key={cred.collegeName} style={{ borderBottom: "1px solid #f1f5f9" }}>
                          <td style={{ padding: "12px 14px", fontWeight: 700 }}>{cred.collegeName}</td>
                          <td style={{ padding: "12px 14px", fontFamily: "monospace" }}>{cred.username}</td>
                          <td style={{ padding: "12px 14px" }}>
                            <code>{shown ? cred.password : "••••••••"}</code>{" "}
                            <button type="button" onClick={() => setRevealedPass((p) => ({ ...p, [cred.collegeName]: !shown }))} style={{ background: "none", border: "none", color: accentHex, fontSize: "11.5px", cursor: "pointer" }}>
                              {shown ? "Hide" : "Show"}
                            </button>
                          </td>
                          <td style={{ padding: "12px 14px", textAlign: "right" }}>
                            <div style={{ display: "inline-flex", gap: "6px" }}>
                              <button
                                type="button"
                                className="admin-studio-btn sm"
                                onClick={() => {
                                  navigator.clipboard.writeText(`${cred.collegeName}\nURL: ${window.location.origin}/college-login\nUsername: ${cred.username}\nPassword: ${cred.password}`);
                                  setCopiedKey(cred.collegeName);
                                  setTimeout(() => setCopiedKey(null), 1800);
                                }}
                              >
                                {copiedKey === cred.collegeName ? "✓ Copied" : "Copy"}
                              </button>
                              <button type="button" className="admin-studio-btn sm danger" onClick={() => onDeleteCollegeCredential(cred.collegeName)}>
                                Revoke
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ── SUB-TAB 4: TEAMS & ROUNDS EVALUATION ── */}
      {subTab === "teams" && (
        <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                className="admin-studio-btn sm"
                style={teamsView === "statuses" ? { background: accentGrad, borderColor: "transparent", color: "#ffffff" } : undefined}
                onClick={() => setTeamsView("statuses")}
              >
                Round Status &amp; Certificates
              </button>
              <button
                type="button"
                className="admin-studio-btn sm"
                style={teamsView === "links" ? { background: accentGrad, borderColor: "transparent", color: "#ffffff" } : undefined}
                onClick={() => setTeamsView("links")}
              >
                Collected Submission Links
              </button>
            </div>
            <input
              type="text"
              className="admin-studio-input"
              placeholder="Filter teams..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: "240px" }}
            />
          </div>

          {filteredRegs.length === 0 ? (
            <div style={{ padding: "36px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "14px" }}>No squads registered yet.</div>
          ) : teamsView === "statuses" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {filteredRegs.map((team) => {
                const isHp = scope === "hackpick";
                const isWomen = team.team_category === "Women's Only Team";
                const cardBg = isHp ? (isWomen ? "#fdf2f8" : "#eff6ff") : "#f8fafc";
                const cardBorder = isHp ? (isWomen ? "#f9a8d4" : "#93c5fd") : "#e2e8f0";
                const ps = team.presentation_schedule || {};
                return (
                <div key={team.id} style={{ padding: "18px", borderRadius: "16px", background: cardBg, border: `1.5px solid ${cardBorder}`, display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                    <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                      <strong style={{ fontSize: "15.5px", color: "#0f172a" }}>{team.team_name}</strong>
                      <code style={{ fontSize: "11px", background: "#ffffff", padding: "2px 7px", borderRadius: "6px", border: "1px solid #cbd5e1", color: "#334155" }}>
                        {team.id}
                      </code>
                      {isHp && (
                        <span
                          style={{
                            fontSize: "10.5px",
                            fontWeight: 800,
                            padding: "2px 9px",
                            borderRadius: "999px",
                            background: isWomen ? "#EC4899" : "#2563EB",
                            color: "#ffffff",
                          }}
                        >
                          {team.team_category || "Regular Team"}
                        </span>
                      )}
                      {team.checkin_id && (
                        <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "6px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#475569" }}>
                          Scan ID: {team.checkin_id}
                        </span>
                      )}
                      <span style={{ fontSize: "12px", color: "#64748b" }}>({team.college_name} • {team.domain})</span>
                    </div>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: isWomen ? "#be185d" : accentHex }}>{team.round_status || "Round 1"}</span>
                  </div>

                  <div className="admin-studio-grid-3">
                    <div>
                      <label className="admin-studio-label">Round Status</label>
                      <CustomSelect
                        compact
                        options={ROUND_STATUS_OPTIONS}
                        value={team.round_status || "Round 1 (PPT & Video Submission)"}
                        onChange={(val) => onUpdateTeamStatus(team.id, { round_status: val })}
                        disabled={updatingTeamId === team.id}
                      />
                    </div>
                    <div>
                      <label className="admin-studio-label">Jury Feedback</label>
                      <input
                        type="text"
                        className="admin-studio-input"
                        defaultValue={team.jury_feedback || ""}
                        placeholder="Add evaluation feedback..."
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          if (v !== (team.jury_feedback || "")) void onUpdateTeamStatus(team.id, { jury_feedback: v });
                        }}
                      />
                    </div>
                    <div>
                      <label className="admin-studio-label">Internship Note</label>
                      <input
                        type="text"
                        className="admin-studio-input"
                        defaultValue={team.internship_reason || ""}
                        placeholder="Shortlist notes..."
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          if (v !== (team.internship_reason || "")) void onUpdateTeamStatus(team.id, { internship_reason: v });
                        }}
                      />
                    </div>
                  </div>

                  {/* Check-In Attendance & Presentation Schedule Allotment */}
                  <div style={{ padding: "12px 14px", borderRadius: "12px", background: "#ffffff", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                      <strong style={{ fontSize: "12px", color: "#0f172a", textTransform: "uppercase" }}>
                        Attendance Check-In &amp; Presentation Allotment
                      </strong>
                      <AnimatedCheckbox
                        checked={Boolean(team.attendance_checked_in)}
                        disabled={updatingTeamId === team.id}
                        onChange={() =>
                          void onUpdateTeamStatus(team.id, {
                            attendance_checked_in: !team.attendance_checked_in,
                            attendance_checked_in_at: !team.attendance_checked_in ? new Date().toISOString() : "",
                          })
                        }
                        label={team.attendance_checked_in ? "Attendance Checked In ✓" : "Mark Venue Attendance Check-In"}
                      />
                    </div>
                    <div className="admin-studio-grid-4">
                      <div>
                        <label className="admin-studio-label">Time Slot</label>
                        <input
                          type="text"
                          className="admin-studio-input"
                          defaultValue={ps.slotTime || ""}
                          placeholder="Feb 27 • 10:30 AM"
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== (ps.slotTime || "")) {
                              void onUpdateTeamStatus(team.id, {
                                presentation_schedule: { ...ps, slotTime: val },
                              });
                            }
                          }}
                        />
                      </div>
                      <div>
                        <label className="admin-studio-label">Jury Name</label>
                        <input
                          type="text"
                          className="admin-studio-input"
                          defaultValue={ps.juryName || ""}
                          placeholder="e.g. Dr. Arvind / Jury 04"
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== (ps.juryName || "")) {
                              void onUpdateTeamStatus(team.id, {
                                presentation_schedule: { ...ps, juryName: val },
                              });
                            }
                          }}
                        />
                      </div>
                      <div>
                        <label className="admin-studio-label">Room Name</label>
                        <input
                          type="text"
                          className="admin-studio-input"
                          defaultValue={ps.roomName || ""}
                          placeholder="e.g. Innovation Hall A"
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== (ps.roomName || "")) {
                              void onUpdateTeamStatus(team.id, {
                                presentation_schedule: { ...ps, roomName: val },
                              });
                            }
                          }}
                        />
                      </div>
                      <div>
                        <label className="admin-studio-label">Table Number</label>
                        <input
                          type="text"
                          className="admin-studio-input"
                          defaultValue={ps.tableNumber || ""}
                          placeholder="e.g. Table 07"
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== (ps.tableNumber || "")) {
                              void onUpdateTeamStatus(team.id, {
                                presentation_schedule: { ...ps, tableNumber: val },
                              });
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="admin-studio-grid-2">
                    <AnimatedCheckbox
                      checked={Boolean(team.internship_selected)}
                      disabled={updatingTeamId === team.id}
                      onChange={() => void onUpdateTeamStatus(team.id, { internship_selected: !team.internship_selected })}
                      label="Internship Selected"
                      subLabel="Shortlisted for Ugham Internship"
                    />
                    <AnimatedCheckbox
                      checked={Boolean(team.certificate_issued || team.is_past_event)}
                      disabled={updatingTeamId === team.id}
                      onChange={() => {
                        const next = !(team.certificate_issued || team.is_past_event);
                        void onUpdateTeamStatus(team.id, {
                          certificate_issued: next,
                          is_past_event: next,
                          certificate_title: team.certificate_title || `${title} — Official Certificate`,
                          certificate_issued_at: next ? new Date().toISOString() : "",
                        });
                      }}
                      label="Issue Certificate & Archive to Past Events"
                      subLabel="Unlocks certificate in Student & College Portals"
                    />
                  </div>
                </div>
                );
              })}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {filteredRegs.map((team) => {
                const subs = team.round_submissions || {};
                const isHp = scope === "hackpick";
                const isWomen = team.team_category === "Women's Only Team";
                return (
                  <div key={team.id} style={{ padding: "16px", borderRadius: "16px", background: isHp ? (isWomen ? "#fdf2f8" : "#eff6ff") : "#f8fafc", border: `1.5px solid ${isHp ? (isWomen ? "#f9a8d4" : "#93c5fd") : "#e2e8f0"}` }}>
                    <strong style={{ fontSize: "15px", color: "#0f172a" }}>{team.team_name}</strong>{" "}
                    <span style={{ fontSize: "12px", color: "#64748b" }}>({team.college_name} • {team.team_category || team.domain})</span>
                    {(subs.round1?.problemStatement || team.problem_statement) && (
                      <div style={{ fontSize: "12px", color: "#334155", marginTop: "6px", fontWeight: 700 }}>
                        Problem Statement: {subs.round1?.problemStatement || team.problem_statement}
                      </div>
                    )}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px", marginTop: "10px" }}>
                      <div style={{ padding: "10px", borderRadius: "10px", background: "#ffffff", border: "1px solid #e2e8f0" }}>
                        <div style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b" }}>ROUND 1</div>
                        {subs.round1?.pptLink ? <a href={subs.round1.pptLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", color: accentHex, display: "block", marginTop: "4px" }}>Drive PPT ↗</a> : <span style={{ fontSize: "12px", color: "#94a3b8" }}>No submission</span>}
                        {subs.round1?.videoLink && <a href={subs.round1.videoLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", color: accentHex, display: "block" }}>Video ↗</a>}
                      </div>
                      <div style={{ padding: "10px", borderRadius: "10px", background: "#ffffff", border: "1px solid #e2e8f0" }}>
                        <div style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b" }}>ROUND 2</div>
                        {subs.round2?.prototypeLink ? <a href={subs.round2.prototypeLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", color: accentHex, display: "block", marginTop: "4px" }}>Prototype PPT ↗</a> : <span style={{ fontSize: "12px", color: "#94a3b8" }}>No submission</span>}
                        {subs.round2?.videoLink && <a href={subs.round2.videoLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", color: accentHex, display: "block" }}>Demo Video ↗</a>}
                      </div>
                      <div style={{ padding: "10px", borderRadius: "10px", background: "#ffffff", border: "1px solid #e2e8f0" }}>
                        <div style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b" }}>ROUND 3</div>
                        {subs.round3?.deckLink ? <a href={subs.round3.deckLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", color: accentHex, display: "block", marginTop: "4px" }}>Finale Deck ↗</a> : <span style={{ fontSize: "12px", color: "#94a3b8" }}>No submission</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── SUB-TAB 5: EMAILS SENT (RELOAD ICON ON UNSENT + OVERALL SEND) ── */}
      {subTab === "emails" && (
        <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "18px" }}>
          {/* KPIs + Overall Dispatch Actions */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {[
                { id: "all" as const, label: `All (${scopedEmails.length})` },
                { id: "sent" as const, label: `Sent (${sentEmailCount})` },
                { id: "pending" as const, label: `In Queue (${pendingEmailCount})` },
                { id: "failed" as const, label: `Not Sent / Failed (${failedEmailCount})` },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setEmailStatusFilter(st.id)}
                  className="admin-studio-btn sm"
                  style={emailStatusFilter === st.id ? { background: accentGrad, borderColor: "transparent", color: "#ffffff" } : undefined}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                disabled={bulkSending || unsentEmailCount === 0}
                onClick={async () => {
                  setBulkSending(true);
                  await onBulkResendEventEmails(scope, true);
                  setBulkSending(false);
                }}
                className="admin-studio-btn sm"
                style={{ borderColor: "#f59e0b", color: "#b45309", background: "#fffbeb" }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" style={{ animation: bulkSending ? "spin 1s linear infinite" : "none" }}>
                  <polyline points="23 4 23 10 17 10"></polyline>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10"></path>
                </svg>
                <span>{bulkSending ? "Sending..." : `Send Unsent (${unsentEmailCount})`}</span>
              </button>

              <button
                type="button"
                disabled={bulkSending || scopedEmails.length === 0}
                onClick={async () => {
                  setBulkSending(true);
                  await onBulkResendEventEmails(scope, false);
                  setBulkSending(false);
                }}
                className="admin-studio-btn sm"
                style={{ background: accentGrad, borderColor: "transparent", color: "#ffffff" }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" style={{ animation: bulkSending ? "spin 1s linear infinite" : "none" }}>
                  <polyline points="23 4 23 10 17 10"></polyline>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                </svg>
                <span>Overall Resend All ({scopedEmails.length})</span>
              </button>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: "660px", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1.5px solid #e2e8f0", color: "#64748b", fontSize: "11px", fontWeight: 800, textTransform: "uppercase" }}>
                  <th style={{ padding: "12px 14px" }}>Student &amp; Email</th>
                  <th style={{ padding: "12px 14px" }}>Squad</th>
                  <th style={{ padding: "12px 14px" }}>Delivery Status</th>
                  <th style={{ padding: "12px 14px", textAlign: "center" }}>Reload / Send Again</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmails.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>No participant email records matched.</td>
                  </tr>
                ) : (
                  filteredEmails.map((item, idx) => {
                    const notSent = item.status !== "sent";
                    const busy = resendingEmail === item.memberEmail;
                    return (
                      <tr key={`${item.registrationId}-${item.memberEmail}-${idx}`} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "12px 14px" }}>
                          <strong style={{ color: "#0f172a" }}>{item.memberName}</strong>
                          <div style={{ fontSize: "11.5px", color: "#64748b" }}>{item.memberEmail}</div>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <span style={{ fontWeight: 600 }}>{item.teamName}</span>{" "}
                          <span style={{ fontSize: "11px", color: "#64748b" }}>({item.role})</span>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <span
                            style={{
                              padding: "3px 9px",
                              borderRadius: "999px",
                              fontSize: "11px",
                              fontWeight: 800,
                              background: notSent ? "rgba(239, 68, 68, 0.12)" : "rgba(16, 185, 129, 0.12)",
                              color: notSent ? "#dc2626" : "#059669",
                            }}
                          >
                            {item.status === "sent" ? "Sent" : item.status === "failed" ? "Not Sent" : "In Queue"}
                          </span>
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "center" }}>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onResendSingleEmail(item.registrationId, item.memberEmail)}
                            title={notSent ? "Retry failed/unsent email" : "Resend confirmation email"}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "6px 12px",
                              borderRadius: "9px",
                              border: notSent ? "1.5px solid #dc2626" : "1px solid #cbd5e1",
                              background: notSent ? "#fef2f2" : "#ffffff",
                              color: notSent ? "#dc2626" : "#334155",
                              fontSize: "12px",
                              fontWeight: 700,
                              cursor: busy ? "wait" : "pointer",
                            }}
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              style={{ animation: busy ? "spin 1s linear infinite" : "none" }}
                            >
                              <polyline points="23 4 23 10 17 10"></polyline>
                              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                            </svg>
                            <span>{busy ? "Sending..." : notSent ? "Retry Email" : "Resend"}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── SUB-TAB 6: JURIES LOGINS MANAGEMENT ── */}
      {subTab === "juries" && (
        <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "18px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                Juries Logins Management ({scopedJuries.length})
              </h3>
              <p style={{ margin: "3px 0 0", fontSize: "12.5px", color: "#64748b" }}>
                Create &amp; manage Jury panel accounts scoped specifically to {title}. Juries sign in at <code>/jury-login</code>.
              </p>
            </div>
            <Link href="/jury-login" target="_blank" className="admin-studio-btn sm">
              Open Jury Login Portal (/jury-login) ↗
            </Link>
          </div>

          {juryMsg && (
            <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", fontSize: "13px", fontWeight: 700 }}>
              ✓ {juryMsg}
            </div>
          )}

          <form onSubmit={handleSaveJurySubmit} style={{ padding: "18px", borderRadius: "16px", background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="admin-studio-grid-3">
              <div>
                <label className="admin-studio-label">Jury Member Name *</label>
                <input type="text" required className="admin-studio-input" placeholder="Dr. Kavitha R" value={juryName} onChange={(e) => setJuryName(e.target.value)} />
              </div>
              <div>
                <label className="admin-studio-label">Jury Email</label>
                <input type="email" className="admin-studio-input" placeholder="kavitha@company.com" value={juryEmail} onChange={(e) => setJuryEmail(e.target.value)} />
              </div>
              <div>
                <label className="admin-studio-label">Panel / Specialization</label>
                <input type="text" className="admin-studio-input" value={jurySpec} onChange={(e) => setJurySpec(e.target.value)} />
              </div>
            </div>
            <div className="admin-studio-grid-2">
              <div>
                <label className="admin-studio-label">Jury Username *</label>
                <input type="text" required className="admin-studio-input" placeholder={`jury_${scope}_01`} value={juryUser} onChange={(e) => setJuryUser(e.target.value)} />
              </div>
              <div>
                <label className="admin-studio-label">Passkey / Password *</label>
                <input type="text" required className="admin-studio-input" value={juryPass} onChange={(e) => setJuryPass(e.target.value)} />
              </div>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button type="submit" disabled={savingJury} className="admin-studio-btn" style={{ background: accentGrad, borderColor: "transparent", color: "#ffffff" }}>
                {savingJury ? "Saving..." : editingJuryId ? "Update Jury Login" : "+ Create Jury Login"}
              </button>
              {editingJuryId && (
                <button type="button" className="admin-studio-btn" onClick={() => { setEditingJuryId(null); setJuryName(""); setJuryEmail(""); setJuryUser(""); }}>
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          {scopedJuries.length === 0 ? (
            <div style={{ padding: "32px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "14px" }}>
              No jury login credentials created for {title} yet.
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: "660px", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b", fontSize: "11px", fontWeight: 800, textTransform: "uppercase" }}>
                    <th style={{ padding: "11px 14px" }}>Jury Name &amp; Panel</th>
                    <th style={{ padding: "11px 14px" }}>Username</th>
                    <th style={{ padding: "11px 14px" }}>Password</th>
                    <th style={{ padding: "11px 14px" }}>Status</th>
                    <th style={{ padding: "11px 14px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {scopedJuries.map((j) => {
                    const shown = !!revealedPass[j.id];
                    return (
                      <tr key={j.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "12px 14px" }}>
                          <strong style={{ color: "#0f172a" }}>{j.name}</strong>
                          <div style={{ fontSize: "11.5px", color: "#64748b" }}>{j.specialization}{j.email ? ` • ${j.email}` : ""}</div>
                        </td>
                        <td style={{ padding: "12px 14px", fontFamily: "monospace", fontWeight: 700 }}>{j.username}</td>
                        <td style={{ padding: "12px 14px" }}>
                          <code>{shown ? j.password : "••••••••"}</code>{" "}
                          <button type="button" onClick={() => setRevealedPass((p) => ({ ...p, [j.id]: !shown }))} style={{ background: "none", border: "none", color: accentHex, fontSize: "11.5px", cursor: "pointer" }}>
                            {shown ? "Hide" : "Show"}
                          </button>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <span style={{ padding: "3px 9px", borderRadius: "999px", fontSize: "11px", fontWeight: 800, background: j.status === "active" ? "#ecfdf5" : "#fef2f2", color: j.status === "active" ? "#059669" : "#dc2626" }}>
                            {j.status.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                            <button
                              type="button"
                              className="admin-studio-btn sm"
                              onClick={() => {
                                navigator.clipboard.writeText(`Jury: ${j.name}\nURL: ${window.location.origin}/jury-login\nUsername: ${j.username}\nPassword: ${j.password}`);
                                setCopiedKey(j.id);
                                setTimeout(() => setCopiedKey(null), 1800);
                              }}
                            >
                              {copiedKey === j.id ? "✓ Copied" : "Copy"}
                            </button>
                            <button
                              type="button"
                              className="admin-studio-btn sm"
                              onClick={() => {
                                setEditingJuryId(j.id);
                                setJuryName(j.name);
                                setJuryEmail(j.email);
                                setJurySpec(j.specialization);
                                setJuryUser(j.username);
                                setJuryPass(j.password);
                              }}
                            >
                              Edit
                            </button>
                            <button type="button" className="admin-studio-btn sm" onClick={() => handleToggleJury(j)}>
                              {j.status === "active" ? "Disable" : "Enable"}
                            </button>
                            <button type="button" className="admin-studio-btn sm danger" onClick={() => handleDeleteJury(j)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── SUB-TAB 7: EVENT EDITION LIFECYCLE & LAUNCH NEXT ── */}
      {subTab === "edition" && (
        <div style={{ background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "22px", display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                className="admin-studio-btn sm"
                style={edArchiveTab === "active" ? { background: accentGrad, borderColor: "transparent", color: "#ffffff" } : undefined}
                onClick={() => setEdArchiveTab("active")}
              >
                Current &amp; Draft Editions ({scopedEditions.filter((e) => e.status !== "past").length})
              </button>
              <button
                type="button"
                className="admin-studio-btn sm"
                style={edArchiveTab === "past" ? { background: accentGrad, borderColor: "transparent", color: "#ffffff" } : undefined}
                onClick={() => setEdArchiveTab("past")}
              >
                Past Archive ({scopedEditions.filter((e) => e.status === "past").length})
              </button>
            </div>
            <button
              type="button"
              className="admin-studio-btn"
              style={{ background: accentGrad, borderColor: "transparent", color: "#ffffff" }}
              onClick={() => onLaunchNextEdition(scope)}
            >
              + Launch Next Edition
            </button>
          </div>

          {editionStudioNode}

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {scopedEditions
              .filter((e) => (edArchiveTab === "past" ? e.status === "past" : e.status !== "past"))
              .map((ed) => (
                <div key={ed.slug} style={{ padding: "18px", borderRadius: "16px", background: "#f8fafc", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <strong style={{ fontSize: "17px", color: "#0f172a" }}>{ed.title}</strong>
                        <span
                          style={{
                            fontSize: "10.5px",
                            fontWeight: 800,
                            padding: "2px 8px",
                            borderRadius: "6px",
                            background: ed.status === "active" ? "#ecfdf5" : ed.status === "draft" ? "#fffbeb" : "#ffffff",
                            color: ed.status === "active" ? "#059669" : ed.status === "draft" ? "#b45309" : "#334155",
                            border: "1px solid #cbd5e1",
                            textTransform: "uppercase",
                          }}
                        >
                          {ed.status === "draft" ? "DRAFT (NOT LIVE)" : ed.status}
                        </span>
                        {ed.registrationClosed && (
                          <span style={{ fontSize: "10.5px", fontWeight: 800, padding: "2px 8px", borderRadius: "6px", background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}>
                            STOPPED
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#64748b", marginTop: "4px" }}>
                        {ed.tagline} • ₹{ed.feeAmount} ({ed.pricingMode === "per_member" ? "per member" : "flat team"}) • {ed.teamSizeMin}–{ed.teamSizeMax} Members
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      {ed.status === "draft" && (
                        <button
                          type="button"
                          className="admin-studio-btn sm"
                          style={{ background: accentGrad, borderColor: "transparent", color: "#ffffff" }}
                          onClick={() => openLaunchChecklist(ed)}
                        >
                          🚀 Launch Live
                        </button>
                      )}
                      <button type="button" className="admin-studio-btn sm" onClick={() => onEditEdition(ed)} style={{ borderColor: accentHex, color: accentHex }}>
                        ✎ Modify Event Details
                      </button>
                      {ed.status === "active" && (
                        <>
                          <button type="button" className="admin-studio-btn sm" onClick={() => onToggleRegistrationClosed(ed.slug, !ed.registrationClosed)}>
                            {ed.registrationClosed ? "Reopen Registration" : "Stop Registration"}
                          </button>
                          <button type="button" className="admin-studio-btn sm" onClick={() => onUpdateEditionStatus(ed.slug, "draft" as any)}>
                            Move to Draft
                          </button>
                        </>
                      )}
                      {ed.status !== "active" && ed.status !== "draft" && (
                        <button type="button" className="admin-studio-btn sm" onClick={() => onUpdateEditionStatus(ed.slug, "active")}>
                          Set Active
                        </button>
                      )}
                      {ed.status !== "past" && (
                        <button type="button" className="admin-studio-btn sm" onClick={() => onUpdateEditionStatus(ed.slug, "past")}>
                          Archive Past
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ── MISSING DETAILS & LAUNCH MODAL FOR DRAFT / SHEPITCH EDITIONS ── */}
      {launchModalEdition && (
        <div
          onClick={() => setLaunchModalEdition(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(10px)",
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
              borderRadius: "24px",
              border: `1.5px solid ${softBorder}`,
              maxWidth: "560px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "26px 28px",
              boxShadow: "0 28px 70px rgba(15, 23, 42, 0.3)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "14px" }}>
              <div>
                <span style={{ fontSize: "10.5px", fontWeight: 800, color: accentHex, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  Launch Preparation Checklist
                </span>
                <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, margin: "4px 0 0", color: "#0f172a" }}>
                  Launch {launchModalEdition.title}
                </h3>
                <p style={{ fontSize: "12.5px", color: "#64748b", margin: "4px 0 0" }}>
                  Confirm any pending dates/links below. Saving will update the main database and publish this edition live to Events Hub.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLaunchModalEdition(null)}
                style={{ background: "#f1f5f9", border: "none", width: "32px", height: "32px", borderRadius: "50%", cursor: "pointer", fontWeight: 800, color: "#475569" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmLaunchEdition} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label className="admin-studio-label">Registration Opens &amp; Closes Window *</label>
                <input
                  type="text"
                  required
                  className="admin-studio-input"
                  placeholder="e.g. Opens Jan 10, 2027 • Closes Feb 15, 2027"
                  value={launchRegWindow}
                  onChange={(e) => setLaunchRegWindow(e.target.value)}
                />
              </div>
              <div>
                <label className="admin-studio-label">Grand Finale / Event Calendar Date *</label>
                <input
                  type="text"
                  required
                  className="admin-studio-input"
                  placeholder="e.g. Mar 20, 2027"
                  value={launchCalendarDate}
                  onChange={(e) => setLaunchCalendarDate(e.target.value)}
                />
              </div>
              <div>
                <label className="admin-studio-label">Schedule &amp; Venue Summary *</label>
                <input
                  type="text"
                  required
                  className="admin-studio-input"
                  placeholder="e.g. Registrations Open • Chennai Hub"
                  value={launchScheduleNote}
                  onChange={(e) => setLaunchScheduleNote(e.target.value)}
                />
              </div>
              <div>
                <label className="admin-studio-label">Tagline / Hero Banner Highlight</label>
                <input
                  type="text"
                  className="admin-studio-input"
                  value={launchTagline}
                  onChange={(e) => setLaunchTagline(e.target.value)}
                />
              </div>
              <div>
                <label className="admin-studio-label">Official WhatsApp Group Invite Link</label>
                <input
                  type="url"
                  className="admin-studio-input"
                  placeholder="https://chat.whatsapp.com/..."
                  value={launchWhatsappLink}
                  onChange={(e) => setLaunchWhatsappLink(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", flexWrap: "wrap", paddingTop: "8px" }}>
                <button
                  type="button"
                  className="admin-studio-btn sm"
                  onClick={() => {
                    const targetEd = launchModalEdition;
                    setLaunchModalEdition(null);
                    onEditEdition(targetEd);
                  }}
                >
                  Open Full Studio Editor Instead
                </button>
                <button
                  type="submit"
                  disabled={launchSaving}
                  className="admin-studio-btn"
                  style={{ background: accentGrad, borderColor: "transparent", color: "#ffffff" }}
                >
                  {launchSaving ? "Launching..." : "Save & Launch Live to Events Hub →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
