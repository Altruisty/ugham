"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UghamLoader } from "@/components/UghamLoader";
import CustomSelect from "@/components/CustomSelect";
import type { EventEditionRecord } from "@/lib/editions";
import type {
  ProfileProjectItem,
  ProfileHighlightItem,
  ProfileCertificateItem,
  ProfileWorkCalendarItem,
  StudentProfileData,
} from "@/lib/studentProfile";

interface PortalUser {
  email: string;
  name: string;
  college: string;
  department: string;
  yearOfStudy: string;
  preferredDomain?: string;
  registrations: any[];
}

const LOGO_GRADIENT = "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)";

function getEventDisplayTitle(raw: string, editions: EventEditionRecord[]): string {
  const matched = editions.find((e) => e.slug === raw);
  if (matched) return matched.title;
  if (raw === "shepitch_coimbatore") return "ShePitch Coimbatore Edition";
  if (raw === "shepitch_chennai" || raw === "shepitch") return "ShePitch Chennai Edition 2";
  if (raw === "hackpick") return "HackPick 2026";
  return raw.replace(/_/g, " ");
}

function resolveCurrentStageIndex(roundStatus?: string, isPast?: boolean): number {
  const s = (roundStatus || "").toLowerCase();
  if (isPast || s.includes("winner")) return 3;
  if (s.includes("round 3")) return 2;
  if (s.includes("round 2")) return 1;
  return 0;
}

export default function StudentProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [editions, setEditions] = useState<EventEditionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState("");
  const [journeyView, setJourneyView] = useState<"active" | "completed">("active");

  const getEventTheme = (rawName: string) => {
    const isHp = rawName.toLowerCase().includes("hackpick");
    return isHp
      ? {
          accent: "#7C3AED",
          secondary: "#C026D3",
          grad: "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)",
          softBg: "rgba(124, 58, 237, 0.07)",
          border: "rgba(124, 58, 237, 0.28)",
          label: "HackPick Arena",
        }
      : {
          accent: "#C026D3",
          secondary: "#7C3AED",
          grad: "linear-gradient(135deg, #C026D3 0%, #7C3AED 100%)",
          softBg: "rgba(192, 38, 211, 0.07)",
          border: "rgba(192, 38, 211, 0.28)",
          label: "ShePitch Arena",
        };
  };

  // Extended Profile State
  const [profile, setProfile] = useState<StudentProfileData>({
    email: "",
    name: "",
    headline: "Student Innovator & Builder",
    location: "Tamil Nadu, India",
    college: "",
    department: "",
    yearOfStudy: "",
    preferredDomain: "AI & SaaS",
    bio: "Passionate student innovator building validated prototypes and real-world software solutions across national hackathons and startup arenas.",
    avatarUrl: "",
    skills: ["Problem Solving", "Prototype Design", "Product Pitching"],
    githubUrl: "",
    linkedinUrl: "",
    portfolioUrl: "",
    otherUrl: "",
    resumeName: "",
    resumeDataUrl: "",
    projects: [],
    highlights: [],
    certificates: [],
    workCalendar: [],
    updatedAt: "",
  });

  // Modals & Inputs
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [newSkillInput, setNewSkillInput] = useState("");
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projTitle, setProjTitle] = useState("");
  const [projRole, setProjRole] = useState("Team Lead & Builder");
  const [projLink, setProjLink] = useState("");
  const [projDesc, setProjDesc] = useState("");

  // LinkedIn-style Highlights modal
  const [highlightModalOpen, setHighlightModalOpen] = useState(false);
  const [hlTitle, setHlTitle] = useState("");
  const [hlSubtitle, setHlSubtitle] = useState("");
  const [hlDate, setHlDate] = useState("");
  const [hlBadge, setHlBadge] = useState("Featured Milestone");
  const [hlLink, setHlLink] = useState("");
  const [hlDesc, setHlDesc] = useState("");

  // Certificates manager modal
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [certTitle, setCertTitle] = useState("");
  const [certIssuer, setCertIssuer] = useState("");
  const [certDate, setCertDate] = useState("");
  const [certId, setCertId] = useState("");
  const [certUrl, setCertUrl] = useState("");
  const [certNotes, setCertNotes] = useState("");

  // Work & Event Calendar state
  const [calMonth, setCalMonth] = useState<Date>(() => new Date());
  const [hoveredCalIso, setHoveredCalIso] = useState<string | null>(null);
  const [clickedCalIso, setClickedCalIso] = useState<string | null>(null);
  const [selectedCalDate, setSelectedCalDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [calModalOpen, setCalModalOpen] = useState(false);
  const [calTitle, setCalTitle] = useState("");
  const [calType, setCalType] = useState<ProfileWorkCalendarItem["type"]>("Project Work");
  const [calNotes, setCalNotes] = useState("");

  useEffect(() => {
    fetch("/api/events/editions")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.editions)) setEditions(data.editions);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const raw = sessionStorage.getItem("ugham_portal_user");
    if (!raw) {
      router.push("/login");
      return;
    }

    try {
      const parsed: PortalUser = JSON.parse(raw);
      setUser(parsed);

      setProfile((prev) => ({
        ...prev,
        email: parsed.email || "",
        name: parsed.name || "",
        college: parsed.college || "",
        department: parsed.department || "",
        yearOfStudy: parsed.yearOfStudy || "",
        preferredDomain: parsed.preferredDomain || prev.preferredDomain,
      }));

      if (parsed.email) {
        Promise.all([
          fetch(`/api/portal/registrations?email=${encodeURIComponent(parsed.email)}`).then((r) => r.json()),
          fetch(`/api/portal/profile?email=${encodeURIComponent(parsed.email)}`).then((r) => r.json()),
        ])
          .then(([regData, profData]) => {
            let nextUser = { ...parsed };
            if (regData?.success && Array.isArray(regData.registrations)) {
              nextUser.registrations = regData.registrations;
            }
            if (profData?.success && profData.profile) {
              const p: StudentProfileData = profData.profile;
              setProfile((prev) => ({
                ...prev,
                ...p,
                name: p.name || nextUser.name,
                college: p.college || nextUser.college,
                department: p.department || nextUser.department,
                yearOfStudy: p.yearOfStudy || nextUser.yearOfStudy,
              }));
              nextUser = {
                ...nextUser,
                name: p.name || nextUser.name,
                college: p.college || nextUser.college,
                department: p.department || nextUser.department,
                preferredDomain: p.preferredDomain || nextUser.preferredDomain,
              };
            }
            setUser(nextUser);
            sessionStorage.setItem("ugham_portal_user", JSON.stringify(nextUser));
          })
          .catch(() => {});
      }
    } catch {
      router.push("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  const persistProfile = async (nextProfile: StudentProfileData, message = "Profile saved") => {
    setProfile(nextProfile);
    setSaving(true);
    try {
      const res = await fetch("/api/portal/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextProfile),
      });
      const data = await res.json();
      if (data.success && data.profile) {
        setProfile(data.profile);
      }
      if (user) {
        const updatedUser = {
          ...user,
          name: nextProfile.name || user.name,
          college: nextProfile.college || user.college,
          department: nextProfile.department || user.department,
          yearOfStudy: nextProfile.yearOfStudy || user.yearOfStudy,
          preferredDomain: nextProfile.preferredDomain || user.preferredDomain,
        };
        setUser(updatedUser);
        sessionStorage.setItem("ugham_portal_user", JSON.stringify(updatedUser));
        window.dispatchEvent(new Event("ugham_auth_change"));
      }
      setStatusBanner(message);
      setTimeout(() => setStatusBanner(""), 3200);
    } catch (err) {
      console.error("Failed to persist profile:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      alert("Please select a profile image under 2 MB.");
      return;
    }
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "avatar");
      fd.append("email", profile.email);
      const res = await fetch("/api/portal/profile/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.success && data.url) {
        await persistProfile({ ...profile, avatarUrl: data.url }, "Profile photo uploaded to R2");
        return;
      }
    } catch {
      // fall through to safe local preview notice below
    }
    alert("Could not upload profile photo to Cloudflare R2 right now. Please try again.");
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5_000_000) {
      alert("Please upload a resume file under 5 MB.");
      return;
    }
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "resume");
      fd.append("email", profile.email);
      const res = await fetch("/api/portal/profile/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.success && data.url) {
        await persistProfile(
          { ...profile, resumeName: file.name, resumeDataUrl: data.url },
          `Resume "${file.name}" uploaded to R2`
        );
        return;
      }
    } catch {
      // fall through
    }
    alert("Could not upload resume to Cloudflare R2 right now. Please try again.");
  };

  const handleAddSkill = () => {
    const clean = newSkillInput.trim();
    if (!clean) return;
    if (profile.skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setNewSkillInput("");
      return;
    }
    const nextSkills = [...profile.skills, clean];
    setNewSkillInput("");
    void persistProfile({ ...profile, skills: nextSkills }, `Added skill "${clean}"`);
  };

  const handleRemoveSkill = (skill: string) => {
    const nextSkills = profile.skills.filter((s) => s !== skill);
    void persistProfile({ ...profile, skills: nextSkills }, `Removed skill "${skill}"`);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) return;
    const item: ProfileProjectItem = {
      id: editingProjectId || `proj_${Date.now()}`,
      title: projTitle.trim(),
      role: projRole.trim() || "Contributor",
      link: projLink.trim(),
      description: projDesc.trim(),
    };
    const nextProjects = editingProjectId
      ? profile.projects.map((p) => (p.id === editingProjectId ? item : p))
      : [item, ...profile.projects];
    setProjectModalOpen(false);
    setEditingProjectId(null);
    setProjTitle("");
    setProjLink("");
    setProjDesc("");
    void persistProfile({ ...profile, projects: nextProjects }, editingProjectId ? "Project updated" : "Project added");
  };

  const handleDeleteProject = (id: string) => {
    const nextProjects = profile.projects.filter((p) => p.id !== id);
    void persistProfile({ ...profile, projects: nextProjects }, "Project removed");
  };

  const handleSaveHighlight = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hlTitle.trim()) return;
    const item: ProfileHighlightItem = {
      id: `hl_${Date.now()}`,
      title: hlTitle.trim(),
      subtitle: hlSubtitle.trim() || "Achievement & Recognition",
      date: hlDate.trim(),
      badge: hlBadge.trim() || "Highlight",
      description: hlDesc.trim(),
      link: hlLink.trim(),
    };
    const next = [item, ...(profile.highlights || [])];
    setHighlightModalOpen(false);
    setHlTitle("");
    setHlSubtitle("");
    setHlDate("");
    setHlLink("");
    setHlDesc("");
    void persistProfile({ ...profile, highlights: next }, "Highlight added to profile");
  };

  const handleDeleteHighlight = (id: string) => {
    const next = (profile.highlights || []).filter((h) => h.id !== id);
    void persistProfile({ ...profile, highlights: next }, "Highlight removed");
  };

  const handleSaveCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certTitle.trim() || !certIssuer.trim()) return;
    const item: ProfileCertificateItem = {
      id: `cert_${Date.now()}`,
      title: certTitle.trim(),
      issuer: certIssuer.trim(),
      issueDate: certDate.trim(),
      credentialId: certId.trim(),
      credentialUrl: certUrl.trim(),
      notes: certNotes.trim(),
    };
    const next = [item, ...(profile.certificates || [])];
    setCertModalOpen(false);
    setCertTitle("");
    setCertIssuer("");
    setCertDate("");
    setCertId("");
    setCertUrl("");
    setCertNotes("");
    void persistProfile({ ...profile, certificates: next }, "Certificate added to profile");
  };

  const handleDeleteCertificate = (id: string) => {
    const next = (profile.certificates || []).filter((c) => c.id !== id);
    void persistProfile({ ...profile, certificates: next }, "Certificate removed");
  };

  const handleSaveCalendarItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!calTitle.trim() || !selectedCalDate) return;
    const item: ProfileWorkCalendarItem = {
      id: `cal_${Date.now()}`,
      date: selectedCalDate,
      title: calTitle.trim(),
      type: calType,
      notes: calNotes.trim(),
    };
    const next = [item, ...(profile.workCalendar || [])];
    setCalModalOpen(false);
    setCalTitle("");
    setCalNotes("");
    void persistProfile({ ...profile, workCalendar: next }, `Activity logged for ${selectedCalDate}`);
  };

  const handleDeleteCalendarItem = (id: string) => {
    const next = (profile.workCalendar || []).filter((c) => c.id !== id);
    void persistProfile({ ...profile, workCalendar: next }, "Calendar entry removed");
  };

  const regs = useMemo(() => (Array.isArray(user?.registrations) ? user.registrations : []), [user]);
  const currentEvents = useMemo(() => regs.filter((r) => !r.is_past_event), [regs]);
  const previousEvents = useMemo(() => regs.filter((r) => Boolean(r.is_past_event)), [regs]);
  const spotlightEvent = useMemo(() => {
    if (journeyView === "active" && currentEvents.length > 0) return currentEvents[0];
    if (journeyView === "completed" && previousEvents.length > 0) return previousEvents[0];
    return currentEvents[0] || previousEvents[0] || null;
  }, [journeyView, currentEvents, previousEvents]);

  const certCount = regs.filter((r) => r.certificate_issued).length + (profile.certificates?.length || 0);

  const eventCalendarDates = useMemo(() => {
    const list: Array<{ id: string; date: string; title: string; type: "Event" | "Project Work" | "Submission" | "Session"; notes?: string; isSystem?: boolean }> = [];
    regs.forEach((r) => {
      const regDate = r.created_at ? new Date(r.created_at).toISOString().slice(0, 10) : "";
      if (regDate) {
        list.push({
          id: `reg_${r.id}`,
          date: regDate,
          title: `${getEventDisplayTitle(r.event_name, editions)} (${r.team_name})`,
          type: "Event",
          notes: r.round_status || "Registered Competition",
          isSystem: true,
        });
      }
    });
    (profile.workCalendar || []).forEach((w) => {
      list.push({ ...w, isSystem: false });
    });
    return list;
  }, [regs, editions, profile.workCalendar]);
  const finalistCount = regs.filter((r) =>
    String(r.round_status || "").toLowerCase().includes("round 3") ||
    String(r.round_status || "").toLowerCase().includes("winner")
  ).length;

  const profileCompletion = useMemo(() => {
    let score = 20;
    if (profile.avatarUrl) score += 15;
    if (profile.headline.trim().length > 4) score += 10;
    if (profile.bio.trim().length > 15) score += 15;
    if (profile.skills.length >= 3) score += 10;
    if (profile.resumeName || profile.portfolioUrl) score += 15;
    if (profile.githubUrl || profile.linkedinUrl) score += 10;
    if (profile.projects.length > 0) score += 5;
    return Math.min(100, score);
  }, [profile]);

  const userInitials = (profile.name || user?.name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || "")
    .join("");

  if (loading || !user) {
    return (
      <div style={{ minHeight: "85vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <UghamLoader label="Loading Participant Profile..." />
      </div>
    );
  }

  return (
    <div style={{ background: "#f8fafc", minHeight: "100vh" }}>
      <div className="unstop-page-wrap">
        {/* Status Toast Row Only When Syncing / Saved */}
        {(statusBanner || saving) && (
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "10px" }}>
            {statusBanner && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 14px",
                  borderRadius: "999px",
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  color: "#047857",
                  fontSize: "12.5px",
                  fontWeight: 800,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                <span>{statusBanner}</span>
              </span>
            )}
            {saving && <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#7C3AED" }}>Syncing changes...</span>}
          </div>
        )}

        {/* ── 1. EXECUTIVE HERO PROFILE CARD ── */}
        <div className="unstop-hero-card">
          <div className="unstop-hero-accent-bar" />

          {/* Avatar + Photo Upload / Replace */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px", flexShrink: 0 }}>
            <div className="unstop-avatar-frame">
              <div className="unstop-avatar-inner">
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt={profile.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <span>{userInitials}</span>
                )}
              </div>
              <label
                title={profile.avatarUrl ? "Replace Profile Photo" : "Upload Profile Photo"}
                style={{
                  position: "absolute",
                  bottom: "2px",
                  right: "2px",
                  width: "34px",
                  height: "34px",
                  borderRadius: "10px",
                  background: "#0f172a",
                  color: "#ffffff",
                  border: "2.5px solid #ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  boxShadow: "0 4px 12px rgba(15,23,42,0.22)",
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                  <circle cx="12" cy="13" r="4"></circle>
                </svg>
                <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleAvatarUpload} />
              </label>
            </div>
            {profile.avatarUrl && (
              <button
                type="button"
                onClick={() => void persistProfile({ ...profile, avatarUrl: "" }, "Profile photo removed")}
                style={{ background: "none", border: "none", color: "#64748b", fontSize: "11.5px", cursor: "pointer" }}
              >
                Remove Photo
              </button>
            )}
          </div>

          {/* LinkedIn / Unstop Clean Executive Hero Identity */}
          <div className="unstop-hero-body" style={{ textAlign: "left" }}>
            <div className="unstop-hero-name-row" style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", justifyContent: "flex-start" }}>
              <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(26px, 3.5vw, 36px)", fontWeight: 900, color: "#0f172a", margin: 0, letterSpacing: "-0.02em" }}>
                {profile.name || user.name}
              </h1>
              <span
                title="Verified Ugham Participant"
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "6px",
                  background: LOGO_GRADIENT,
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </span>
            </div>

            {/* Big Prominent Headline with Clean Professional Border */}
            <div
              style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: "clamp(17px, 2.2vw, 20px)",
                fontWeight: 700,
                color: "#0f172a",
                marginTop: "10px",
                padding: "10px 16px",
                borderRadius: "10px",
                background: "#f8fafc",
                border: "1.5px solid #e2e8f0",
                borderLeft: "4px solid #7C3AED",
                lineHeight: 1.4,
              }}
            >
              {profile.headline || "Student Innovator & Builder"}
            </div>

            {/* Clean Single Metadata Row (No Redundant Mini-Boxes or Icons) */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "8px 14px",
                marginTop: "8px",
                fontSize: "13.5px",
                color: "#64748b",
                fontWeight: 500,
              }}
            >
              <strong style={{ color: "#334155", fontWeight: 600 }}>{profile.college || user.college}</strong>
              {profile.yearOfStudy && <span>• {profile.yearOfStudy}</span>}
              <span>• {profile.location || "Tamil Nadu, India"}</span>
            </div>

            {/* Clean Bio */}
            {profile.bio && (
              <p style={{ margin: "14px 0 0", fontSize: "14.5px", color: "#475569", lineHeight: 1.65, maxWidth: "780px" }}>
                {profile.bio}
              </p>
            )}

            {/* Skills Row */}
            <div style={{ marginTop: "14px", textAlign: "left" }}>
              <div className="unstop-hero-skills" style={{ gap: "8px", marginBottom: "14px" }}>
                {profile.skills.map((skill) => (
                  <span key={skill} className="unstop-skill-pill">
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Top Quick Links Bar (Visible Immediately at Top for College & Peer View) */}
            <div style={{ marginTop: "12px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
              {[
                { key: "github", label: "GitHub", url: profile.githubUrl },
                { key: "portfolio", label: "Portfolio", url: profile.portfolioUrl },
                { key: "linkedin", label: "LinkedIn", url: profile.linkedinUrl },
                { key: "other", label: "Other Link", url: profile.otherUrl || "" },
              ].map((lnk) =>
                lnk.url ? (
                  <a
                    key={lnk.key}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "6px 12px",
                      borderRadius: "999px",
                      background: "#f8fafc",
                      border: "1.5px solid #cbd5e1",
                      color: "#0f172a",
                      fontSize: "12px",
                      fontWeight: 700,
                      textDecoration: "none",
                    }}
                  >
                    <span>{lnk.label}</span>
                    <span style={{ color: "#7C3AED" }}>↗</span>
                  </a>
                ) : (
                  <button
                    key={lnk.key}
                    type="button"
                    onClick={() => setEditModalOpen(true)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "6px 11px",
                      borderRadius: "999px",
                      background: "#ffffff",
                      border: "1px dashed #cbd5e1",
                      color: "#64748b",
                      fontSize: "11.5px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    + Add {lnk.label}
                  </button>
                )
              )}
            </div>

            {/* Clean Action Buttons Row */}
            <div className="unstop-hero-actions" style={{ gap: "10px", marginTop: "14px" }}>
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="glacier-btn"
                style={{
                  height: "42px",
                  padding: "0 20px",
                  borderRadius: "10px",
                  background: LOGO_GRADIENT,
                  border: "none",
                  color: "#ffffff",
                  fontSize: "13.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
                <span>Edit Profile</span>
              </button>

              <label
                className="glacier-btn"
                style={{
                  height: "42px",
                  padding: "0 18px",
                  borderRadius: "11px",
                  background: "#f8fafc",
                  border: "1.5px solid #cbd5e1",
                  color: "#0f172a",
                  fontSize: "13.5px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="17 8 12 3 7 8"></polyline>
                  <line x1="12" y1="3" x2="12" y2="15"></line>
                </svg>
                <span>{profile.resumeName ? "Replace Resume" : "Upload Resume"}</span>
                <input type="file" accept=".pdf,.doc,.docx" style={{ display: "none" }} onChange={handleResumeUpload} />
              </label>

              {profile.portfolioUrl && (
                <a
                  href={profile.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glacier-btn"
                  style={{
                    height: "42px",
                    padding: "0 18px",
                    borderRadius: "11px",
                    background: "#ffffff",
                    border: "1.5px solid #cbd5e1",
                    color: "#0f172a",
                    fontSize: "13.5px",
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "7px",
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                  </svg>
                  <span>Portfolio</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => router.push("/portal?tab=support")}
                className="glacier-btn"
                style={{
                  height: "42px",
                  padding: "0 18px",
                  borderRadius: "11px",
                  background: "#f5f3ff",
                  border: "1.5px solid #ddd6fe",
                  color: "#6D28D9",
                  fontSize: "13.5px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
                <span>Support Desk</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── 2. TWO-COLUMN MAIN PROFILE ARCHITECTURE ── */}
        <div className="unstop-layout-grid">
          {/* LEFT RAIL */}
          <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            {/* Progress Snapshot */}
            <div className="unstop-card">
              <h2 className="unstop-card-title">
                <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
                  <span className="unstop-icon-badge">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                      <polyline points="17 6 23 6 23 12"></polyline>
                    </svg>
                  </span>
                  <span>Progress Snapshot</span>
                </span>
              </h2>

              <div style={{ marginTop: "18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", fontSize: "13.5px", fontWeight: 700, color: "#334155" }}>
                  <span>Profile Strength</span>
                  <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "16px", color: "#7C3AED" }}>{profileCompletion}%</strong>
                </div>
                <div style={{ width: "100%", height: "9px", borderRadius: "999px", background: "#e2e8f0", overflow: "hidden" }}>
                  <div style={{ width: `${profileCompletion}%`, height: "100%", background: LOGO_GRADIENT, borderRadius: "999px", transition: "width 0.35s ease" }} />
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "20px" }}>
                {[
                  {
                    label: "Total Events",
                    sub: "all enrolled arenas",
                    val: regs.length,
                    fg: "#7C3AED",
                    bg: "rgba(124, 58, 237, 0.09)",
                    icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                      </svg>
                    ),
                  },
                  {
                    label: "Current Active",
                    sub: "in-progress rounds",
                    val: currentEvents.length,
                    fg: "#C026D3",
                    bg: "rgba(192, 38, 211, 0.09)",
                    icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                      </svg>
                    ),
                  },
                  {
                    label: "Finalist Stages",
                    sub: "Round 3 / Finale",
                    val: finalistCount,
                    fg: "#4F46E5",
                    bg: "rgba(79, 70, 229, 0.09)",
                    icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                        <path d="M4 22h16"></path>
                        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path>
                        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path>
                        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path>
                      </svg>
                    ),
                  },
                  {
                    label: "Verified Certificates",
                    sub: "issued credentials",
                    val: certCount,
                    fg: "#7C3AED",
                    bg: "rgba(124, 58, 237, 0.1)",
                    icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                        <circle cx="12" cy="8" r="7"></circle>
                        <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>
                      </svg>
                    ),
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 14px",
                      borderRadius: "14px",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <span style={{ width: "36px", height: "36px", borderRadius: "10px", background: row.bg, color: row.fg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {row.icon}
                      </span>
                      <div>
                        <div style={{ fontSize: "13.5px", fontWeight: 800, color: "#0f172a" }}>{row.label}</div>
                        <div style={{ fontSize: "11.5px", color: "#64748b" }}>{row.sub}</div>
                      </div>
                    </div>
                    <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "21px", fontWeight: 900, color: row.fg }}>{row.val}</strong>
                  </div>
                ))}
              </div>
            </div>

            {/* Recognition & Focus Cards (Strictly Ugham Theme Colors, Zero Emojis) */}
            <div className="unstop-card">
              <h2 className="unstop-card-title">
                <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
                  <span className="unstop-icon-badge">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                  </span>
                  <span>Recognition &amp; Focus</span>
                </span>
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "16px" }}>
                <div style={{ padding: "14px 12px", borderRadius: "14px", background: "rgba(124, 58, 237, 0.06)", border: "1px solid rgba(124, 58, 237, 0.2)", textAlign: "center" }}>
                  <div style={{ color: "#7C3AED", display: "flex", justifyContent: "center", marginBottom: "6px" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                    </svg>
                  </div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#4c1d95" }}>Verified Innovator</div>
                </div>
                <div style={{ padding: "14px 12px", borderRadius: "14px", background: certCount > 0 ? "rgba(124, 58, 237, 0.08)" : "#f8fafc", border: certCount > 0 ? "1px solid rgba(124, 58, 237, 0.28)" : "1px solid #e2e8f0", textAlign: "center" }}>
                  <div style={{ color: certCount > 0 ? "#7C3AED" : "#64748b", display: "flex", justifyContent: "center", marginBottom: "6px" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <circle cx="12" cy="8" r="7"></circle>
                      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>
                    </svg>
                  </div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: certCount > 0 ? "#5b21b6" : "#475569" }}>
                    {certCount > 0 ? "Certified Builder" : "Credential Track"}
                  </div>
                </div>
                <div style={{ padding: "14px 12px", borderRadius: "14px", background: finalistCount > 0 ? "rgba(192, 38, 211, 0.07)" : "#f8fafc", border: finalistCount > 0 ? "1px solid rgba(192, 38, 211, 0.24)" : "1px solid #e2e8f0", textAlign: "center" }}>
                  <div style={{ color: finalistCount > 0 ? "#C026D3" : "#64748b", display: "flex", justifyContent: "center", marginBottom: "6px" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                  </div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: finalistCount > 0 ? "#86198f" : "#475569" }}>
                    {finalistCount > 0 ? "Grand Finalist" : "Finale Aspirant"}
                  </div>
                </div>
                <div style={{ padding: "14px 12px", borderRadius: "14px", background: "rgba(79, 70, 229, 0.07)", border: "1px solid rgba(79, 70, 229, 0.22)", textAlign: "center" }}>
                  <div style={{ color: "#4F46E5", display: "flex", justifyContent: "center", marginBottom: "6px" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="2" y1="12" x2="22" y2="12"></line>
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                    </svg>
                  </div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#312e81" }}>{profile.preferredDomain || "Open Track"}</div>
                </div>
              </div>
            </div>

            {/* Resume & Verified Social Links */}
            <div className="unstop-card">
              <div className="unstop-card-title">
                <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
                  <span className="unstop-icon-badge">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14 2 14 8 20 8"></polyline>
                    </svg>
                  </span>
                  <span>Resume &amp; Links</span>
                </span>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  style={{ background: "none", border: "none", color: "#7C3AED", fontSize: "12.5px", fontWeight: 800, cursor: "pointer" }}
                >
                  Edit Links
                </button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "16px" }}>
                <div style={{ padding: "14px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    Resume Document
                  </div>
                  <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a", marginTop: "4px", wordBreak: "break-word" }}>
                    {profile.resumeName || "No resume uploaded yet"}
                  </div>
                  <div style={{ display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap" }}>
                    <label style={{ padding: "6px 12px", borderRadius: "8px", background: "#0f172a", color: "#ffffff", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>
                      {profile.resumeName ? "Replace Resume" : "Upload Resume"}
                      <input type="file" accept=".pdf,.doc,.docx" style={{ display: "none" }} onChange={handleResumeUpload} />
                    </label>
                    {profile.resumeDataUrl && (
                      <a
                        href={profile.resumeDataUrl}
                        download={profile.resumeName || "resume.pdf"}
                        style={{ padding: "6px 12px", borderRadius: "8px", background: "#ffffff", border: "1px solid #cbd5e1", color: "#0f172a", fontSize: "12px", fontWeight: 700, textDecoration: "none" }}
                      >
                        Download
                      </a>
                    )}
                  </div>
                </div>

                {[
                  { label: "GitHub Profile", val: profile.githubUrl },
                  { label: "LinkedIn Profile", val: profile.linkedinUrl },
                  { label: "Personal Portfolio", val: profile.portfolioUrl },
                  { label: "Other Link (Coding / Showcase)", val: profile.otherUrl || "" },
                ].map((lnk) => (
                  <div key={lnk.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", padding: "11px 14px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                    <span style={{ fontSize: "13px", fontWeight: 700, color: "#334155" }}>{lnk.label}</span>
                    {lnk.val ? (
                      <a href={lnk.val} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12.5px", fontWeight: 800, color: "#7C3AED", textDecoration: "none" }}>
                        Open Link →
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditModalOpen(true)}
                        style={{ background: "none", border: "none", color: "#64748b", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                      >
                        + Add URL
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT MAIN COLUMN */}
          <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            {/* Skills & Competencies Manager */}
            <div className="unstop-card">
              <div className="unstop-card-title">
                <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
                  <span className="unstop-icon-badge">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <polyline points="16 18 22 12 16 6"></polyline>
                      <polyline points="8 6 2 12 8 18"></polyline>
                    </svg>
                  </span>
                  <span>Skills &amp; Core Competencies</span>
                </span>
                <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 700 }}>{profile.skills.length} skills</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "16px", marginBottom: "16px" }}>
                {profile.skills.map((skill) => (
                  <span key={skill} className="unstop-skill-pill">
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      style={{ background: "none", border: "none", color: "#7C3AED", fontWeight: 900, cursor: "pointer", padding: 0, fontSize: "14px", lineHeight: 1 }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <input
                  type="text"
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add a technical or domain skill (e.g. React, UI/UX, Machine Learning)..."
                  className="admin-studio-input"
                  style={{ flex: 1, minWidth: "220px" }}
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="admin-studio-btn primary"
                >
                  + Add Skill
                </button>
              </div>
            </div>

            {/* My Competition Journey: Single Spotlighted Event (Active Preferred, Else Last Completed) in Event Color Theme */}
            <div className="unstop-card">
              <div className="unstop-card-title" style={{ flexWrap: "wrap", marginBottom: "20px" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
                  <span className="unstop-icon-badge">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <circle cx="12" cy="12" r="10"></circle>
                      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>
                    </svg>
                  </span>
                  <span>My Competition Journey</span>
                </span>

                {currentEvents.length > 0 && previousEvents.length > 0 && (
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {[
                      { id: "active" as const, label: "Current Event" },
                      { id: "completed" as const, label: "Last Completed Event" },
                    ].map((opt) => {
                      const active = journeyView === opt.id;
                      const previewTheme = getEventTheme(
                        opt.id === "active"
                          ? currentEvents[0]?.event_name || ""
                          : previousEvents[0]?.event_name || ""
                      );
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setJourneyView(opt.id)}
                          style={{
                            padding: "7px 14px",
                            borderRadius: "999px",
                            border: active ? "1.5px solid transparent" : "1.5px solid #cbd5e1",
                            background: active ? previewTheme.grad : "#ffffff",
                            color: active ? "#ffffff" : "#475569",
                            fontSize: "12.5px",
                            cursor: "pointer",
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {!spotlightEvent ? (
                <div style={{ padding: "36px 20px", textAlign: "center", color: "#64748b", fontSize: "14px", background: "#f8fafc", borderRadius: "16px", border: "1.5px dashed #cbd5e1" }}>
                  No enrolled competition recorded yet. Explore active arenas in{" "}
                  <Link href="/events-hub" style={{ color: "#7C3AED", fontWeight: 700 }}>Activities Hub</Link>.
                </div>
              ) : (() => {
                const reg = spotlightEvent;
                const isPrevious = Boolean(reg.is_past_event);
                const stageIdx = resolveCurrentStageIndex(reg.round_status, isPrevious);
                const isCert = Boolean(reg.certificate_issued);
                const theme = getEventTheme(reg.event_name);

                const shortRounds = [
                  { code: "01", name: "Concept & PPT", state: stageIdx > 0 ? "Completed" : "In Progress" },
                  { code: "02", name: "Prototype & Video", state: stageIdx > 1 ? "Completed" : stageIdx === 1 ? "Active Stage" : "Upcoming" },
                  { code: "03", name: "Grand Finale", state: isPrevious || stageIdx >= 3 ? "Completed" : stageIdx === 2 ? "Active Stage" : "Upcoming" },
                ];

                return (
                  <div
                    style={{
                      padding: "26px",
                      borderRadius: "20px",
                      background: theme.softBg,
                      border: `1.5px solid ${theme.border}`,
                      display: "flex",
                      flexDirection: "column",
                      gap: "20px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "14px" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "10px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "4px 11px",
                              borderRadius: "999px",
                              background: theme.grad,
                              color: "#ffffff",
                              textTransform: "uppercase",
                              letterSpacing: "0.05em",
                            }}
                          >
                            {isPrevious ? "Previous Event • Completed" : "Current Event • Active"}
                          </span>
                          {isCert && (
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 700,
                                padding: "4px 11px",
                                borderRadius: "999px",
                                background: "#ffffff",
                                color: theme.accent,
                                border: `1px solid ${theme.border}`,
                              }}
                            >
                              Certificate Issued
                            </span>
                          )}
                        </div>
                        <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "21px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px 0" }}>
                          {getEventDisplayTitle(reg.event_name, editions)} — Team {reg.team_name}
                        </h3>
                        <div style={{ fontSize: "13.5px", color: "#475569", lineHeight: 1.55 }}>
                          Current Stage: <strong style={{ color: theme.accent }}>{reg.round_status || "Round 1 Active"}</strong> • Domain: {reg.domain}
                          {reg.track ? ` • ${reg.track}` : ""}
                        </div>
                      </div>

                      <Link
                        href="/portal?tab=my-events"
                        className="glacier-btn"
                        style={{
                          padding: "9px 16px",
                          borderRadius: "10px",
                          background: "#ffffff",
                          border: `1.5px solid ${theme.border}`,
                          color: theme.accent,
                          fontSize: "12.5px",
                          textDecoration: "none",
                        }}
                      >
                        Open Event Flow →
                      </Link>
                    </div>

                    {/* Short 3-Round Flow Styled Using Event Theme */}
                    <div className="unstop-mini-rounds" style={{ gap: "12px", marginTop: 0 }}>
                      {shortRounds.map((sr, rIdx) => {
                        const done = sr.state === "Completed";
                        const activeNow = sr.state === "Active Stage" || sr.state === "In Progress";
                        return (
                          <div
                            key={sr.code}
                            className="unstop-mini-round-step"
                            style={{
                              padding: "14px 16px",
                              borderRadius: "14px",
                              borderColor: activeNow || done ? theme.border : "#e2e8f0",
                              background: activeNow ? "#ffffff" : done ? "rgba(255, 255, 255, 0.85)" : "rgba(255, 255, 255, 0.55)",
                              boxShadow: activeNow ? `0 8px 20px ${theme.softBg}` : "none",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                              <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "11px", fontWeight: 800, color: activeNow || done ? theme.accent : "#64748b" }}>
                                ROUND {sr.code}
                              </span>
                              <span
                                style={{
                                  fontSize: "10.5px",
                                  fontWeight: 700,
                                  padding: "2px 8px",
                                  borderRadius: "999px",
                                  background: activeNow ? theme.grad : done ? theme.softBg : "#f1f5f9",
                                  color: activeNow ? "#ffffff" : done ? theme.accent : "#64748b",
                                }}
                              >
                                {sr.state}
                              </span>
                            </div>
                            <strong style={{ fontSize: "13.5px", color: "#0f172a" }}>{sr.name}</strong>
                            {rIdx === 0 && reg.round_submissions?.round1?.pptLink && (
                              <span style={{ fontSize: "11px", color: theme.accent, fontWeight: 600, marginTop: "3px" }}>
                                Deliverable Linked
                              </span>
                            )}
                            {rIdx === 1 && reg.round_submissions?.round2?.prototypeLink && (
                              <span style={{ fontSize: "11px", color: theme.accent, fontWeight: 600, marginTop: "3px" }}>
                                Prototype Linked
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {reg.jury_feedback && (
                      <div
                        style={{
                          fontSize: "13px",
                          color: "#334155",
                          background: "#ffffff",
                          border: `1px solid ${theme.border}`,
                          padding: "13px 16px",
                          borderRadius: "12px",
                          lineHeight: 1.55,
                        }}
                      >
                        <strong style={{ color: theme.accent }}>Jury Review Note:</strong> {reg.jury_feedback}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Portfolio & Featured Projects */}
            <div className="unstop-card">
              <div className="unstop-card-title">
                <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
                  <span className="unstop-icon-badge">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                      <line x1="8" y1="21" x2="16" y2="21"></line>
                      <line x1="12" y1="17" x2="12" y2="21"></line>
                    </svg>
                  </span>
                  <span>Portfolio &amp; Featured Projects</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProjectId(null);
                    setProjTitle("");
                    setProjRole("Team Lead & Developer");
                    setProjLink("");
                    setProjDesc("");
                    setProjectModalOpen(true);
                  }}
                  className="admin-studio-btn sm primary"
                >
                  + Add Project
                </button>
              </div>

              {profile.projects.length === 0 ? (
                <div style={{ marginTop: "16px", padding: "26px", borderRadius: "14px", background: "#f8fafc", border: "1.5px dashed #cbd5e1", textAlign: "center", color: "#64748b", fontSize: "13.5px" }}>
                  Showcase your hackathon prototypes, pitch decks, or GitHub builds here.
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px", marginTop: "16px" }}>
                  {profile.projects.map((p) => (
                    <div key={p.id} style={{ padding: "16px", borderRadius: "16px", background: "#f8fafc", border: "1.5px solid #e2e8f0", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "12px" }}>
                      <div>
                        <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "16px", color: "#0f172a", display: "block" }}>{p.title}</strong>
                        <span style={{ fontSize: "12px", fontWeight: 700, color: "#7C3AED", display: "block", marginTop: "3px" }}>{p.role}</span>
                        {p.description && <p style={{ fontSize: "13px", color: "#475569", margin: "8px 0 0", lineHeight: 1.55 }}>{p.description}</p>}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                        {p.link ? (
                          <a href={p.link} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12.5px", fontWeight: 800, color: "#7C3AED", textDecoration: "none" }}>
                            View Build →
                          </a>
                        ) : (
                          <span />
                        )}
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProjectId(p.id);
                              setProjTitle(p.title);
                              setProjRole(p.role);
                              setProjLink(p.link || "");
                              setProjDesc(p.description);
                              setProjectModalOpen(true);
                            }}
                            className="admin-studio-btn sm"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(p.id)}
                            className="admin-studio-btn sm danger"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* LinkedIn-Style Featured Highlights Showcase */}
            <div className="unstop-card">
              <div className="unstop-card-title">
                <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
                  <span className="unstop-icon-badge" style={{ background: LOGO_GRADIENT, color: "#ffffff" }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                  </span>
                  <span>
                    Featured Highlights
                    <span style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#64748b", fontFamily: "'Inter', sans-serif" }}>
                      LinkedIn-style spotlight pinned for colleges, juries &amp; industry mentors
                    </span>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setHighlightModalOpen(true)}
                  className="admin-studio-btn sm primary"
                >
                  + Add Highlight
                </button>
              </div>

              {(profile.highlights || []).length === 0 ? (
                <div style={{ marginTop: "16px", padding: "26px", borderRadius: "16px", background: "#f8fafc", border: "1.5px dashed #cbd5e1", textAlign: "center", color: "#64748b", fontSize: "13.5px" }}>
                  Pin standout awards, hackathon finals, live demos, publications, or leadership achievements here just like LinkedIn Featured.
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "16px", marginTop: "18px" }}>
                  {(profile.highlights || []).map((hl) => (
                    <div
                      key={hl.id}
                      style={{
                        borderRadius: "18px",
                        background: "#ffffff",
                        border: "1.5px solid #e9d5ff",
                        overflow: "hidden",
                        boxShadow: "0 10px 28px rgba(124, 58, 237, 0.06)",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                      }}
                    >
                      <div>
                        {/* LinkedIn-style Featured top media/spotlight band */}
                        <div
                          style={{
                            padding: "12px 16px",
                            background: "linear-gradient(135deg, rgba(124,58,237,0.12) 0%, rgba(236,72,153,0.1) 100%)",
                            borderBottom: "1px solid #f3e8ff",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#7C3AED", background: "#ffffff", padding: "4px 10px", borderRadius: "999px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                            Featured • {hl.badge || "Highlight"}
                          </span>
                          {hl.date && <span style={{ fontSize: "11px", color: "#4c1d95", fontWeight: 700 }}>{hl.date}</span>}
                        </div>
                        <div style={{ padding: "16px" }}>
                          <strong style={{ fontFamily: "'Outfit', sans-serif", fontSize: "16px", color: "#0f172a", display: "block" }}>{hl.title}</strong>
                          <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#9333EA", display: "block", marginTop: "3px" }}>{hl.subtitle}</span>
                          {hl.description && <p style={{ fontSize: "13px", color: "#475569", margin: "10px 0 0", lineHeight: 1.55 }}>{hl.description}</p>}
                        </div>
                      </div>
                      <div style={{ padding: "12px 16px", borderTop: "1px solid #f1f5f9", background: "#f8fafc", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                        {hl.link ? (
                          <a href={hl.link} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12.5px", fontWeight: 800, color: "#7C3AED", textDecoration: "none" }}>
                            Open Featured Link ↗
                          </a>
                        ) : (
                          <span style={{ fontSize: "11.5px", color: "#94a3b8" }}>Verified Student Spotlight</span>
                        )}
                        <button type="button" onClick={() => handleDeleteHighlight(hl.id)} className="admin-studio-btn sm danger">
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Certificates Manager (Premium Horizontal-Scrolling Big Certificate Showcase) */}
            <div className="unstop-card" id="certificates-section">
              <div className="unstop-card-title" style={{ flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: "2px" }}>
                    Verified Academic &amp; Event Credentials
                  </span>
                  <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: "21px", fontWeight: 900, color: "#0f172a" }}>
                    My Certificates &amp; Credentials ({certCount})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCertModalOpen(true)}
                  className="admin-studio-btn primary"
                  style={{ padding: "10px 18px", fontSize: "13px", fontWeight: 800 }}
                >
                  + Add Certificate
                </button>
              </div>

              {certCount === 0 ? (
                <div style={{ marginTop: "16px", padding: "32px 24px", borderRadius: "16px", background: "#f8fafc", border: "1.5px dashed #cbd5e1", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
                  No certificates added yet. Upload technical or achievement certificates so your College Mentor can view and verify them from the College Portal.
                </div>
              ) : (
                <div className="profile-cert-scroll-track" style={{ marginTop: "14px" }}>
                  {regs
                    .filter((r) => r.certificate_issued)
                    .map((r) => (
                      <div
                        key={`evcert-${r.id}`}
                        style={{
                          flex: "0 0 clamp(300px, 44vw, 390px)",
                          scrollSnapAlign: "start",
                          borderRadius: "20px",
                          overflow: "hidden",
                          border: "1.5px solid #e9d5ff",
                          background: "#ffffff",
                          boxShadow: "0 12px 30px rgba(124, 58, 237, 0.1)",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                        }}
                      >
                        <div style={{ padding: "20px 22px", background: "linear-gradient(135deg, #1e1b4b 0%, #581c87 65%, #7C3AED 100%)", color: "#ffffff" }}>
                          <span style={{ fontSize: "10px", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "#f0abfc" }}>
                            UGHAM VERIFIED CREDENTIAL
                          </span>
                          <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, margin: "8px 0 4px 0", lineHeight: 1.25 }}>
                            {r.certificate_title || `${getEventDisplayTitle(r.event_name, editions)} Certificate`}
                          </h4>
                          <div style={{ fontSize: "13px", color: "#e2e8f0", fontWeight: 600 }}>
                            {getEventDisplayTitle(r.event_name, editions)}
                          </div>
                        </div>
                        <div style={{ padding: "18px 22px", display: "flex", flexDirection: "column", gap: "12px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12.5px", color: "#475569" }}>
                            <span>Squad: <strong style={{ color: "#0f172a" }}>{r.team_name}</strong></span>
                            <code style={{ fontWeight: 800, color: "#7C3AED", background: "#faf5ff", padding: "3px 8px", borderRadius: "6px" }}>{r.id}</code>
                          </div>
                          <Link
                            href="/portal?tab=certificates"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "11px 16px",
                              borderRadius: "10px",
                              background: LOGO_GRADIENT,
                              color: "#ffffff",
                              fontSize: "13px",
                              fontWeight: 800,
                              textDecoration: "none",
                            }}
                          >
                            View &amp; Download Certificate →
                          </Link>
                        </div>
                      </div>
                    ))}

                  {(profile.certificates || []).map((c) => (
                    <div
                      key={c.id}
                      style={{
                        flex: "0 0 clamp(300px, 44vw, 390px)",
                        scrollSnapAlign: "start",
                        borderRadius: "20px",
                        overflow: "hidden",
                        border: "1.5px solid #e2e8f0",
                        background: "#ffffff",
                        boxShadow: "0 10px 26px rgba(15, 23, 42, 0.06)",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                      }}
                    >
                      <div style={{ padding: "20px 22px", background: "linear-gradient(135deg, #0f172a 0%, #334155 100%)", color: "#ffffff" }}>
                        <span style={{ fontSize: "10px", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "#cbd5e1" }}>
                          {c.issuer}
                        </span>
                        <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, margin: "8px 0 4px 0", lineHeight: 1.25 }}>
                          {c.title}
                        </h4>
                        <div style={{ fontSize: "12.5px", color: "#e2e8f0" }}>
                          {c.issueDate ? `Issued: ${c.issueDate}` : "Uploaded Credential"}
                        </div>
                      </div>
                      <div style={{ padding: "18px 22px", display: "flex", flexDirection: "column", gap: "12px" }}>
                        <div style={{ fontSize: "12.5px", color: "#475569", minHeight: "36px" }}>
                          {c.credentialId && <div>Credential ID: <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{c.credentialId}</strong></div>}
                          {c.notes && <div style={{ marginTop: "3px" }}>{c.notes}</div>}
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                          {c.credentialUrl ? (
                            <a
                              href={c.credentialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                flex: 1,
                                textAlign: "center",
                                padding: "10px 14px",
                                borderRadius: "10px",
                                background: "#faf5ff",
                                border: "1.5px solid #e9d5ff",
                                color: "#7C3AED",
                                fontSize: "12.5px",
                                fontWeight: 800,
                                textDecoration: "none",
                              }}
                            >
                              Verify Credential ↗
                            </a>
                          ) : <span style={{ flex: 1 }} />}
                          <button type="button" onClick={() => handleDeleteCertificate(c.id)} className="admin-studio-btn sm danger">
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Interactive Activity & Work Date Calendar */}
            <div className="unstop-card">
              <div className="unstop-card-title" style={{ flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
                  <span className="unstop-icon-badge">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                      <line x1="16" y1="2" x2="16" y2="6"></line>
                      <line x1="8" y1="2" x2="8" y2="6"></line>
                      <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                  </span>
                  <span>Work &amp; Event Activity Calendar</span>
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <button
                    type="button"
                    className="admin-studio-btn sm"
                    onClick={() => setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                  >
                    ‹
                  </button>
                  <span style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", minWidth: "110px", textAlign: "center" }}>
                    {calMonth.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                  </span>
                  <button
                    type="button"
                    className="admin-studio-btn sm"
                    onClick={() => setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                  >
                    ›
                  </button>
                  <button type="button" onClick={() => setCalModalOpen(true)} className="admin-studio-btn sm primary">
                    + Log Date
                  </button>
                </div>
              </div>

              {(() => {
                const yr = calMonth.getFullYear();
                const mo = calMonth.getMonth();
                const firstDay = new Date(yr, mo, 1).getDay();
                const daysInMonth = new Date(yr, mo + 1, 0).getDate();
                const cells: Array<number | null> = [
                  ...Array(firstDay).fill(null),
                  ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
                ];
                const itemsForSelected = eventCalendarDates.filter((it) => it.date === selectedCalDate);
                return (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "18px", marginTop: "16px" }}>
                    <div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "4px", textAlign: "center", fontSize: "10.5px", fontWeight: 800, color: "#64748b", marginBottom: "6px" }}>
                        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                          <div key={d}>{d}</div>
                        ))}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "5px" }}>
                        {cells.map((day, idx) => {
                          if (!day) return <div key={`empty-${idx}`} />;
                          const iso = `${yr}-${String(mo + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                          const dayItems = eventCalendarDates.filter((it) => it.date === iso);
                          const hasItems = dayItems.length > 0;
                          const isSel = selectedCalDate === iso;
                          const isHov = hoveredCalIso === iso;
                          const isClk = clickedCalIso === iso;
                          const showCalTooltip = (isHov || isClk) && dayItems.length > 0;
                          const colIdx = idx % 7;
                          return (
                            <div
                              key={iso}
                              style={{ position: "relative" }}
                              onMouseEnter={() => {
                                if (hasItems && typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
                                  setHoveredCalIso(iso);
                                }
                              }}
                              onMouseLeave={() => setHoveredCalIso(null)}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCalDate(iso);
                                  if (hasItems) {
                                    setClickedCalIso((prev) => (prev === iso ? null : iso));
                                  } else {
                                    setClickedCalIso(null);
                                  }
                                }}
                                style={{
                                  width: "100%",
                                  height: "36px",
                                  borderRadius: "9px",
                                  border: isSel ? "2px solid #7C3AED" : hasItems ? "1.5px solid #c084fc" : "1px solid #e2e8f0",
                                  background: isSel ? LOGO_GRADIENT : hasItems ? "rgba(124, 58, 237, 0.09)" : "#ffffff",
                                  color: isSel ? "#ffffff" : "#0f172a",
                                  fontSize: "12.5px",
                                  fontWeight: isSel || hasItems ? 800 : 500,
                                  cursor: "pointer",
                                  position: "relative",
                                }}
                              >
                                {day}
                                {hasItems && !isSel && (
                                  <span style={{ position: "absolute", bottom: "3px", left: "50%", transform: "translateX(-50%)", width: "5px", height: "5px", borderRadius: "2px", background: "#C026D3" }} />
                                )}
                              </button>
                              {showCalTooltip && (
                                <div
                                  role="tooltip"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setClickedCalIso(null);
                                  }}
                                  style={{
                                    position: "absolute",
                                    bottom: "calc(100% + 8px)",
                                    left: colIdx <= 1 ? "0px" : colIdx >= 5 ? "auto" : "50%",
                                    right: colIdx >= 5 ? "0px" : "auto",
                                    transform: colIdx <= 1 || colIdx >= 5 ? "none" : "translateX(-50%)",
                                    minWidth: "180px",
                                    maxWidth: "min(230px, 78vw)",
                                    zIndex: 60,
                                    background: "#0f172a",
                                    color: "#ffffff",
                                    borderRadius: "10px",
                                    padding: "10px 12px",
                                    border: "1px solid rgba(192, 132, 252, 0.4)",
                                    boxShadow: "0 14px 32px rgba(15, 23, 42, 0.35)",
                                    textAlign: "left",
                                    cursor: isClk ? "pointer" : "default",
                                  }}
                                >
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                                    <span style={{ fontSize: "10px", fontWeight: 800, color: "#f0abfc", textTransform: "uppercase" }}>
                                      {iso} • Purpose
                                    </span>
                                    <button
                                      type="button"
                                      aria-label="Close popup"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setClickedCalIso(null);
                                        setHoveredCalIso(null);
                                      }}
                                      style={{
                                        background: "rgba(255,255,255,0.12)",
                                        border: "none",
                                        borderRadius: "6px",
                                        color: "#ffffff",
                                        fontSize: "12px",
                                        fontWeight: 800,
                                        padding: "3px 7px",
                                        cursor: "pointer",
                                        lineHeight: 1,
                                      }}
                                    >
                                      ✕
                                    </button>
                                  </div>
                                  {dayItems.map((it) => (
                                    <div key={it.id} style={{ fontSize: "12px", marginTop: "3px", lineHeight: 1.35 }}>
                                      <strong style={{ display: "block", color: "#ffffff" }}>{it.title}</strong>
                                      {it.notes && <span style={{ color: "#cbd5e1", fontSize: "11px" }}>{it.notes}</span>}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ padding: "16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "10px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <strong style={{ fontSize: "13.5px", color: "#0f172a" }}>Activities on {selectedCalDate}</strong>
                        <button type="button" onClick={() => setCalModalOpen(true)} style={{ background: "none", border: "none", color: "#7C3AED", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}>
                          + Add
                        </button>
                      </div>
                      {itemsForSelected.length === 0 ? (
                        <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                          No work log or event scheduled for this date. Select any highlighted date or log a new item.
                        </p>
                      ) : (
                        itemsForSelected.map((it) => (
                          <div key={it.id} style={{ padding: "10px 12px", borderRadius: "10px", background: "#ffffff", border: "1px solid #e2e8f0" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                              <span style={{ fontSize: "10px", fontWeight: 800, color: "#7C3AED", textTransform: "uppercase" }}>{it.type}</span>
                              {!it.isSystem && (
                                <button type="button" onClick={() => handleDeleteCalendarItem(it.id)} style={{ background: "none", border: "none", color: "#7C3AED", fontSize: "11px", fontWeight: 700, cursor: "pointer" }}>
                                  Remove
                                </button>
                              )}
                            </div>
                            <strong style={{ fontSize: "13px", color: "#0f172a", display: "block", marginTop: "2px" }}>{it.title}</strong>
                            {it.notes && <span style={{ fontSize: "11.5px", color: "#64748b" }}>{it.notes}</span>}
                          </div>
                        ))
                      )}

                      {eventCalendarDates.length > 0 && (
                        <div style={{ marginTop: "6px", paddingTop: "10px", borderTop: "1px solid #e2e8f0" }}>
                          <div style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", marginBottom: "6px" }}>
                            All Logged Dates ({eventCalendarDates.length})
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: "5px", maxHeight: "130px", overflowY: "auto" }}>
                            {eventCalendarDates.slice(0, 6).map((it) => (
                              <button
                                key={`summary-${it.id}`}
                                type="button"
                                onClick={() => setSelectedCalDate(it.date)}
                                style={{ textAlign: "left", background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "6px 10px", fontSize: "12px", color: "#334155", cursor: "pointer", display: "flex", justifyContent: "space-between", gap: "8px" }}
                              >
                                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.title}</span>
                                <strong style={{ color: "#7C3AED", flexShrink: 0 }}>{it.date}</strong>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* ── EDIT FULL PROFILE MODAL ── */}
      {editModalOpen && (
        <div className="section-picker-backdrop" onClick={() => setEditModalOpen(false)}>
          <form
            className="modal-animate-in"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              setEditModalOpen(false);
              void persistProfile(profile, "Profile updated and saved");
            }}
            style={{
              width: "100%",
              maxWidth: "620px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#ffffff",
              borderRadius: "24px",
              border: "1.5px solid #e2e8f0",
              padding: "28px",
              boxShadow: "0 28px 70px rgba(15, 23, 42, 0.35)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "21px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                Edit Student Profile
              </h3>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="admin-studio-btn sm"
              >
                ✕
              </button>
            </div>

            <div className="admin-studio-grid-2">
              <div>
                <label className="admin-studio-label">Full Name *</label>
                <input type="text" required className="admin-studio-input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
              </div>
              <div>
                <label className="admin-studio-label">Headline / Role</label>
                <input type="text" className="admin-studio-input" value={profile.headline} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} />
              </div>
            </div>

            <div className="admin-studio-grid-2">
              <div>
                <label className="admin-studio-label">Location</label>
                <input type="text" className="admin-studio-input" value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} />
              </div>
              <div>
                <label className="admin-studio-label">Preferred Domain</label>
                <input type="text" className="admin-studio-input" value={profile.preferredDomain} onChange={(e) => setProfile({ ...profile, preferredDomain: e.target.value })} />
              </div>
            </div>

            <div className="admin-studio-grid-2">
              <div>
                <label className="admin-studio-label">College / Institution</label>
                <input type="text" className="admin-studio-input" value={profile.college} onChange={(e) => setProfile({ ...profile, college: e.target.value })} />
              </div>
              <div>
                <label className="admin-studio-label">Department</label>
                <input type="text" className="admin-studio-input" value={profile.department} onChange={(e) => setProfile({ ...profile, department: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="admin-studio-label">About / Bio</label>
              <textarea rows={3} className="admin-studio-textarea" value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} />
            </div>

            <div className="admin-studio-grid-2">
              <div>
                <label className="admin-studio-label">GitHub URL</label>
                <input type="url" className="admin-studio-input" placeholder="https://github.com/..." value={profile.githubUrl} onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })} />
              </div>
              <div>
                <label className="admin-studio-label">LinkedIn URL</label>
                <input type="url" className="admin-studio-input" placeholder="https://linkedin.com/in/..." value={profile.linkedinUrl} onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })} />
              </div>
              <div>
                <label className="admin-studio-label">Portfolio URL</label>
                <input type="url" className="admin-studio-input" placeholder="https://..." value={profile.portfolioUrl} onChange={(e) => setProfile({ ...profile, portfolioUrl: e.target.value })} />
              </div>
              <div>
                <label className="admin-studio-label">Other Link (Behance / Kaggle / Coding)</label>
                <input type="url" className="admin-studio-input" placeholder="https://..." value={profile.otherUrl || ""} onChange={(e) => setProfile({ ...profile, otherUrl: e.target.value })} />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
              <button type="button" onClick={() => setEditModalOpen(false)} className="admin-studio-btn">Cancel</button>
              <button type="submit" className="admin-studio-btn primary">Save Profile Changes →</button>
            </div>
          </form>
        </div>
      )}

      {/* ── ADD / EDIT PROJECT MODAL ── */}
      {projectModalOpen && (
        <div className="section-picker-backdrop" onClick={() => setProjectModalOpen(false)}>
          <form
            className="modal-animate-in"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveProject}
            style={{
              width: "100%",
              maxWidth: "480px",
              background: "#ffffff",
              borderRadius: "22px",
              border: "1.5px solid #e2e8f0",
              padding: "26px",
              boxShadow: "0 28px 64px rgba(15, 23, 42, 0.35)",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
              {editingProjectId ? "Edit Project" : "Add Featured Project"}
            </h3>
            <div>
              <label className="admin-studio-label">Project Title *</label>
              <input type="text" required className="admin-studio-input" value={projTitle} onChange={(e) => setProjTitle(e.target.value)} placeholder="e.g. EcoGrid Smart Energy Monitor" />
            </div>
            <div>
              <label className="admin-studio-label">Your Role</label>
              <input type="text" className="admin-studio-input" value={projRole} onChange={(e) => setProjRole(e.target.value)} placeholder="e.g. Full Stack Lead" />
            </div>
            <div>
              <label className="admin-studio-label">Live Demo / GitHub Link</label>
              <input type="url" className="admin-studio-input" value={projLink} onChange={(e) => setProjLink(e.target.value)} placeholder="https://github.com/..." />
            </div>
            <div>
              <label className="admin-studio-label">Short Description</label>
              <textarea rows={3} className="admin-studio-textarea" value={projDesc} onChange={(e) => setProjDesc(e.target.value)} placeholder="What problem does it solve and what did you build?" />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
              <button type="button" onClick={() => setProjectModalOpen(false)} className="admin-studio-btn">Cancel</button>
              <button type="submit" className="admin-studio-btn primary">{editingProjectId ? "Update Project" : "Save Project"}</button>
            </div>
          </form>
        </div>
      )}
      {/* ── ADD HIGHLIGHT MODAL ── */}
      {highlightModalOpen && (
        <div className="section-picker-backdrop" onClick={() => setHighlightModalOpen(false)}>
          <form
            className="modal-animate-in"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveHighlight}
            style={{ width: "100%", maxWidth: "480px", background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "26px", boxShadow: "0 28px 64px rgba(15, 23, 42, 0.35)", display: "flex", flexDirection: "column", gap: "14px" }}
          >
            <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, margin: 0, color: "#0f172a" }}>Add Student Highlight</h3>
            <div>
              <label className="admin-studio-label">Highlight Title *</label>
              <input type="text" required className="admin-studio-input" value={hlTitle} onChange={(e) => setHlTitle(e.target.value)} placeholder="e.g. National Hackathon Top 10 Finalist" />
            </div>
            <div className="admin-studio-grid-2">
              <div>
                <label className="admin-studio-label">Organisation / Event</label>
                <input type="text" className="admin-studio-input" value={hlSubtitle} onChange={(e) => setHlSubtitle(e.target.value)} placeholder="e.g. UGHAM Chennai" />
              </div>
              <div>
                <label className="admin-studio-label">Badge / Date</label>
                <input type="text" className="admin-studio-input" value={hlDate} onChange={(e) => setHlDate(e.target.value)} placeholder="e.g. Dec 2026" />
              </div>
            </div>
            <div>
              <label className="admin-studio-label">Category Tag</label>
              <input type="text" className="admin-studio-input" value={hlBadge} onChange={(e) => setHlBadge(e.target.value)} placeholder="Award / Finalist / Leadership" />
            </div>
            <div>
              <label className="admin-studio-label">Proof / Showcase URL</label>
              <input type="url" className="admin-studio-input" value={hlLink} onChange={(e) => setHlLink(e.target.value)} placeholder="https://..." />
            </div>
            <div>
              <label className="admin-studio-label">Short Description</label>
              <textarea rows={3} className="admin-studio-textarea" value={hlDesc} onChange={(e) => setHlDesc(e.target.value)} placeholder="Share impact, outcome, or metrics..." />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button type="button" onClick={() => setHighlightModalOpen(false)} className="admin-studio-btn">Cancel</button>
              <button type="submit" className="admin-studio-btn primary">Save Highlight</button>
            </div>
          </form>
        </div>
      )}

      {/* ── ADD CERTIFICATE MODAL ── */}
      {certModalOpen && (
        <div className="section-picker-backdrop" onClick={() => setCertModalOpen(false)}>
          <form
            className="modal-animate-in"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveCertificate}
            style={{ width: "100%", maxWidth: "480px", background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "26px", boxShadow: "0 28px 64px rgba(15, 23, 42, 0.35)", display: "flex", flexDirection: "column", gap: "14px" }}
          >
            <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, margin: 0, color: "#0f172a" }}>Add Certificate</h3>
            <div>
              <label className="admin-studio-label">Certificate Name *</label>
              <input type="text" required className="admin-studio-input" value={certTitle} onChange={(e) => setCertTitle(e.target.value)} placeholder="e.g. AWS Cloud Practitioner / Hackathon Merit" />
            </div>
            <div className="admin-studio-grid-2">
              <div>
                <label className="admin-studio-label">Issuing Organisation *</label>
                <input type="text" required className="admin-studio-input" value={certIssuer} onChange={(e) => setCertIssuer(e.target.value)} placeholder="e.g. UGHAM / NPTEL / Coursera" />
              </div>
              <div>
                <label className="admin-studio-label">Issue Date</label>
                <input type="date" className="admin-studio-input" value={certDate} onChange={(e) => setCertDate(e.target.value)} />
              </div>
            </div>
            <div className="admin-studio-grid-2">
              <div>
                <label className="admin-studio-label">Credential ID</label>
                <input type="text" className="admin-studio-input" value={certId} onChange={(e) => setCertId(e.target.value)} placeholder="e.g. CERT-84210" />
              </div>
              <div>
                <label className="admin-studio-label">Credential Verification URL</label>
                <input type="url" className="admin-studio-input" value={certUrl} onChange={(e) => setCertUrl(e.target.value)} placeholder="https://..." />
              </div>
            </div>
            <div>
              <label className="admin-studio-label">Notes</label>
              <input type="text" className="admin-studio-input" value={certNotes} onChange={(e) => setCertNotes(e.target.value)} placeholder="Track / Grade / Achievement details..." />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button type="button" onClick={() => setCertModalOpen(false)} className="admin-studio-btn">Cancel</button>
              <button type="submit" className="admin-studio-btn primary">Save Certificate</button>
            </div>
          </form>
        </div>
      )}

      {/* ── LOG WORK CALENDAR ITEM MODAL ── */}
      {calModalOpen && (
        <div className="section-picker-backdrop" onClick={() => setCalModalOpen(false)}>
          <form
            className="modal-animate-in"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveCalendarItem}
            style={{ width: "100%", maxWidth: "440px", background: "#ffffff", borderRadius: "22px", border: "1.5px solid #e2e8f0", padding: "26px", boxShadow: "0 28px 64px rgba(15, 23, 42, 0.35)", display: "flex", flexDirection: "column", gap: "14px" }}
          >
            <h3 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "20px", fontWeight: 900, margin: 0, color: "#0f172a" }}>Log Work / Event Date</h3>
            <div className="admin-studio-grid-2">
              <div>
                <label className="admin-studio-label">Date *</label>
                <input type="date" required className="admin-studio-input" value={selectedCalDate} onChange={(e) => setSelectedCalDate(e.target.value)} />
              </div>
              <div>
                <label className="admin-studio-label">Activity Type</label>
                <CustomSelect
                  compact
                  options={["Project Work", "Event", "Submission", "Session"]}
                  value={calType}
                  onChange={(val) => setCalType(val as ProfileWorkCalendarItem["type"])}
                />
              </div>
            </div>
            <div>
              <label className="admin-studio-label">Title *</label>
              <input type="text" required className="admin-studio-input" value={calTitle} onChange={(e) => setCalTitle(e.target.value)} placeholder="e.g. Built Round 2 API prototype" />
            </div>
            <div>
              <label className="admin-studio-label">Notes</label>
              <textarea rows={2} className="admin-studio-textarea" value={calNotes} onChange={(e) => setCalNotes(e.target.value)} placeholder="Summary of work completed..." />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button type="button" onClick={() => setCalModalOpen(false)} className="admin-studio-btn">Cancel</button>
              <button type="submit" className="admin-studio-btn primary">Save Activity Date</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
