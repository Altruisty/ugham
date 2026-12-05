"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { EventEditionRecord } from "@/lib/editions";
import type { ProfileProjectItem, StudentProfileData } from "@/lib/studentProfile";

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
  const [copiedHandle, setCopiedHandle] = useState(false);
  const [journeyView, setJourneyView] = useState<"active" | "completed">("active");

  const getEventTheme = (rawName: string) => {
    const isHp = rawName.toLowerCase().includes("hackpick");
    return isHp
      ? {
          accent: "#2563EB",
          secondary: "#4F46E5",
          grad: "linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)",
          softBg: "rgba(37, 99, 235, 0.07)",
          border: "rgba(37, 99, 235, 0.28)",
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
    resumeName: "",
    resumeDataUrl: "",
    projects: [],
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

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_800_000) {
      alert("Please select a profile image under 1.8 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        void persistProfile({ ...profile, avatarUrl: reader.result }, "Profile photo updated");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_500_000) {
      alert("Please upload a resume file under 2.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        void persistProfile(
          { ...profile, resumeName: file.name, resumeDataUrl: reader.result },
          `Resume "${file.name}" uploaded`
        );
      }
    };
    reader.readAsDataURL(file);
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

  const regs = useMemo(() => (Array.isArray(user?.registrations) ? user.registrations : []), [user]);
  const currentEvents = useMemo(() => regs.filter((r) => !r.is_past_event), [regs]);
  const previousEvents = useMemo(() => regs.filter((r) => Boolean(r.is_past_event)), [regs]);
  const spotlightEvent = useMemo(() => {
    if (journeyView === "active" && currentEvents.length > 0) return currentEvents[0];
    if (journeyView === "completed" && previousEvents.length > 0) return previousEvents[0];
    return currentEvents[0] || previousEvents[0] || null;
  }, [journeyView, currentEvents, previousEvents]);

  const certCount = regs.filter((r) => r.certificate_issued).length;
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

  const profileSlugHandle = (profile.name || user?.email?.split("@")[0] || "participant")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  if (loading || !user) {
    return (
      <div style={{ minHeight: "85vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b", fontWeight: 700 }}>
        Loading Participant Profile...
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
                  borderRadius: "50%",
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

          {/* Identity, Fixed-Width Titled Details & Primary Actions */}
          <div className="unstop-hero-body">
            <div className="unstop-hero-name-row" style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: "clamp(24px, 3.2vw, 34px)", fontWeight: 900, color: "#0f172a", margin: 0, letterSpacing: "-0.02em" }}>
                {profile.name || user.name}
              </h1>
              <span
                title="Verified Ugham Participant"
                style={{
                  width: "24px",
                  height: "24px",
                  borderRadius: "50%",
                  background: LOGO_GRADIENT,
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  boxShadow: "0 4px 10px rgba(124, 58, 237, 0.25)",
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </span>
            </div>

            {/* Structured Fixed-Width Profile Metadata Cards with Explicit Titles */}
            <div className="unstop-hero-details-grid">
              <div className="unstop-hero-detail-box">
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.3" style={{ flexShrink: 0 }}>
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                  </svg>
                  <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Role / Headline
                  </span>
                </div>
                <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a", lineHeight: 1.4 }}>
                  {profile.headline || "Student Innovator & Builder"}
                </div>
              </div>

              <div className="unstop-hero-detail-box">
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.3" style={{ flexShrink: 0 }}>
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Location
                  </span>
                </div>
                <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a", lineHeight: 1.4 }}>
                  {profile.location || "Tamil Nadu, India"}
                </div>
              </div>

              <div className="unstop-hero-detail-box">
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.3" style={{ flexShrink: 0 }}>
                    <path d="M3 21h18"></path>
                    <path d="M5 21V7l8-4v18"></path>
                    <path d="M19 21V11l-6-4"></path>
                  </svg>
                  <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Institution
                  </span>
                </div>
                <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a", lineHeight: 1.4 }}>
                  {profile.college || user.college} {profile.yearOfStudy ? `• ${profile.yearOfStudy}` : ""}
                </div>
              </div>
            </div>

            {/* About Section with Explicit Title */}
            <div style={{ marginTop: "14px", padding: "14px 16px", borderRadius: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", textAlign: "left" }}>
              <div style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "5px" }}>
                About Participant
              </div>
              <p style={{ margin: 0, fontSize: "14px", color: "#334155", lineHeight: 1.65 }}>
                {profile.bio}
              </p>
            </div>

            {/* Skills Title & Pills */}
            <div style={{ marginTop: "14px", textAlign: "left" }}>
              <div style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "8px" }}>
                Core Skills
              </div>
              <div className="unstop-hero-skills" style={{ gap: "8px" }}>
                {profile.skills.map((skill) => (
                  <span key={skill} className="unstop-skill-pill">
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Shareable Profile Link Title */}
            <div style={{ marginTop: "14px", marginBottom: "16px", textAlign: "left" }}>
              <div style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>
                Public Profile Link
              </div>
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/portal/profile#${profileSlugHandle}`;
                  navigator.clipboard?.writeText(url);
                  setCopiedHandle(true);
                  setTimeout(() => setCopiedHandle(false), 2200);
                }}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  color: "#7C3AED",
                  fontSize: "13.5px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" style={{ flexShrink: 0 }}>
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                </svg>
                <span>ugham.in/u/{profileSlugHandle}</span>
                {copiedHandle && <span style={{ color: "#7C3AED" }}>• Copied</span>}
              </button>
            </div>

            {/* Clean Action Buttons Row */}
            <div className="unstop-hero-actions" style={{ gap: "10px" }}>
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="glacier-btn"
                style={{
                  height: "42px",
                  padding: "0 20px",
                  borderRadius: "11px",
                  background: LOGO_GRADIENT,
                  border: "none",
                  color: "#ffffff",
                  fontSize: "13.5px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 8px 20px rgba(124, 58, 237, 0.22)",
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
                onClick={() => window.dispatchEvent(new Event("ugham_open_support_modal"))}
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
                <span>Support Query Desk</span>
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
                    fg: "#059669",
                    bg: "rgba(16, 185, 129, 0.1)",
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
                <div style={{ padding: "14px 12px", borderRadius: "14px", background: certCount > 0 ? "rgba(16, 185, 129, 0.08)" : "#f8fafc", border: certCount > 0 ? "1px solid rgba(16, 185, 129, 0.28)" : "1px solid #e2e8f0", textAlign: "center" }}>
                  <div style={{ color: certCount > 0 ? "#059669" : "#64748b", display: "flex", justifyContent: "center", marginBottom: "6px" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <circle cx="12" cy="8" r="7"></circle>
                      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>
                    </svg>
                  </div>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: certCount > 0 ? "#065f46" : "#475569" }}>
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
                  <Link href="/events-hub" style={{ color: "#7C3AED", fontWeight: 700 }}>Events Hub</Link>.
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

            <div className="admin-studio-grid-3">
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
    </div>
  );
}
