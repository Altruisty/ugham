"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import CustomSelect from "@/components/CustomSelect";

interface SupportTicketItem {
  id: string;
  title: string;
  category: string;
  message: string;
  status: "open" | "solved";
  createdAt: string;
  solvedAt?: string;
}

const SUPPORT_CATEGORY_OPTIONS = [
  { value: "General Inquiry", label: "General Portal Inquiry" },
  { value: "Event Rounds & Submissions", label: "Event Rounds & Submissions" },
  { value: "Payment & Registration", label: "Payment & Registration" },
  { value: "Certificates & Internships", label: "Certificates & Internships" },
  { value: "Technical Issue", label: "Technical / Login Issue" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [portalUser, setPortalUser] = useState<any>(null);
  const [activePortalTab, setActivePortalTab] = useState<string>("dashboard");
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);
  const profileDropdownRef = useRef<HTMLDivElement | null>(null);

  // Support Query Modal states
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [supportTitle, setSupportTitle] = useState("");
  const [supportCategory, setSupportCategory] = useState("General Inquiry");
  const [supportMessage, setSupportMessage] = useState("");
  const [submittingSupport, setSubmittingSupport] = useState(false);
  const [supportError, setSupportError] = useState("");
  const [supportSuccessTicket, setSupportSuccessTicket] = useState<SupportTicketItem | null>(null);
  const [mySupportTickets, setMySupportTickets] = useState<SupportTicketItem[]>([]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const syncTabFromUrl = () => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab") || "dashboard";
      setActivePortalTab(tab);
    }
  };

  const checkAuth = () => {
    try {
      const savedUser = sessionStorage.getItem("ugham_portal_user");
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        setPortalUser(parsed);
      } else {
        setPortalUser(null);
      }
    } catch {
      setPortalUser(null);
    }
  };

  useEffect(() => {
    checkAuth();
    syncTabFromUrl();
    setIsOpen(false);
    setProfileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onDocClick = (ev: MouseEvent) => {
      if (
        profileMenuOpen &&
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(ev.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [profileMenuOpen]);

  useEffect(() => {
    const handleTabEvent = (e: any) => {
      if (e?.detail) setActivePortalTab(e.detail);
      else syncTabFromUrl();
    };
    const handleOpenSupportEvent = () => {
      setSupportSuccessTicket(null);
      setSupportError("");
      setSupportModalOpen(true);
      try {
        const savedUser = sessionStorage.getItem("ugham_portal_user");
        const parsed = savedUser ? JSON.parse(savedUser) : null;
        if (parsed?.email) void fetchMyTickets(parsed.email);
      } catch {}
    };
    window.addEventListener("ugham_auth_change", checkAuth);
    window.addEventListener("ugham_portal_tab_change", handleTabEvent);
    window.addEventListener("ugham_open_support_modal", handleOpenSupportEvent);
    window.addEventListener("popstate", syncTabFromUrl);
    window.addEventListener("storage", checkAuth);
    return () => {
      window.removeEventListener("ugham_auth_change", checkAuth);
      window.removeEventListener("ugham_portal_tab_change", handleTabEvent);
      window.removeEventListener("ugham_open_support_modal", handleOpenSupportEvent);
      window.removeEventListener("popstate", syncTabFromUrl);
      window.removeEventListener("storage", checkAuth);
    };
  }, []);

  const fetchMyTickets = async (email: string) => {
    try {
      const res = await fetch(`/api/support-queries?email=${encodeURIComponent(email)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.queries)) {
        setMySupportTickets(data.queries);
      }
    } catch {
      // silent fetch failure
    }
  };

  const handleSubmitSupportQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portalUser?.email) return;
    if (!supportTitle.trim() || !supportMessage.trim()) {
      setSupportError("Please enter both a query title and details.");
      return;
    }

    setSubmittingSupport(true);
    setSupportError("");
    try {
      const res = await fetch("/api/support-queries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userName: portalUser.name || portalUser.email.split("@")[0],
          userEmail: portalUser.email,
          collegeName: portalUser.college || "",
          category: supportCategory,
          title: supportTitle.trim(),
          message: supportMessage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to submit support query.");
      }
      setSupportSuccessTicket(data.query);
      setSupportTitle("");
      setSupportMessage("");
      void fetchMyTickets(portalUser.email);
    } catch (err: any) {
      setSupportError(err.message || "Failed to submit support query.");
    } finally {
      setSubmittingSupport(false);
    }
  };

  const handleLogout = () => {
    fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    sessionStorage.removeItem("ugham_portal_user");
    sessionStorage.removeItem("ugham_admin_auth");
    setPortalUser(null);
    setSupportModalOpen(false);
    setProfileMenuOpen(false);
    setIsOpen(false);
    window.dispatchEvent(new Event("ugham_auth_change"));
    router.push("/login");
  };

  const handleStudentTabNav = (tab: string) => {
    setActivePortalTab(tab);
    setProfileMenuOpen(false);
    setIsOpen(false);
    const targetUrl = tab === "dashboard" ? "/portal" : `/portal?tab=${tab}`;
    if (pathname === "/portal") {
      window.history.pushState({}, "", targetUrl);
      window.dispatchEvent(new CustomEvent("ugham_portal_tab_change", { detail: tab }));
    } else {
      router.push(targetUrl);
    }
  };

  const isStudentMode =
    Boolean(portalUser) &&
    !pathname.startsWith("/myadmin") &&
    !pathname.startsWith("/college-");

  return (
    <>
      <nav id="navbar" className={isScrolled ? "scrolled" : ""}>
        <div className="nav-inner">
          <Link
            href={isStudentMode ? "/portal" : "/"}
            style={{ display: "flex", alignItems: "center", textDecoration: "none" }}
          >
            <img
              src="/assets/img/logo.png"
              alt="Ugham"
              style={{ height: "90px", objectFit: "contain", transform: "scale(1.1)" }}
            />
          </Link>

          {isStudentMode ? (
            <ul className={`nav-links ${isOpen ? "open" : ""}`} id="navLinks">
              <li>
                <a
                  href="/portal"
                  onClick={(e) => {
                    e.preventDefault();
                    handleStudentTabNav("dashboard");
                  }}
                  className={pathname === "/portal" && activePortalTab === "dashboard" ? "active-link" : ""}
                >
                  HOME
                </a>
              </li>
              <li>
                <a
                  href="/portal?tab=my-events"
                  onClick={(e) => {
                    e.preventDefault();
                    handleStudentTabNav("my-events");
                  }}
                  className={pathname === "/portal" && (activePortalTab === "my-events" || activePortalTab === "my-activities") ? "active-link" : ""}
                >
                  MY ACTIVITIES
                </a>
              </li>
              <li>
                <Link
                  href="/events-hub"
                  className={pathname === "/events-hub" || pathname === "/activities-hub" ? "active-link" : ""}
                  onClick={() => setIsOpen(false)}
                >
                  ACTIVITIES HUB
                </Link>
              </li>
              <li className="nav-student-actions">
                <div className="nav-profile-dropdown-wrap" ref={profileDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    aria-label="Open Student Profile Menu"
                    aria-expanded={profileMenuOpen}
                    title="Student Account Menu"
                    className={`glacier-btn nav-profile-icon-btn ${
                      profileMenuOpen || pathname === "/portal/profile" ? "active" : ""
                    }`}
                    style={
                      profileMenuOpen || pathname === "/portal/profile"
                        ? { background: "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)", color: "#ffffff", borderColor: "transparent" }
                        : undefined
                    }
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                  </button>

                  {profileMenuOpen && (
                    <div className="nav-profile-dropdown-menu modal-animate-in" role="menu">
                      <div style={{ padding: "8px 12px 10px", borderBottom: "1px solid #f1f5f9", marginBottom: "6px" }}>
                        <div style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {portalUser?.name || "Student Account"}
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {portalUser?.email}
                        </div>
                      </div>

                      <button
                        type="button"
                        role="menuitem"
                        className={`nav-profile-dropdown-item ${pathname === "/portal/profile" ? "active" : ""}`}
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setIsOpen(false);
                          router.push("/portal/profile");
                        }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                          <circle cx="12" cy="7" r="4"></circle>
                        </svg>
                        <span>Profile</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        className={`nav-profile-dropdown-item ${pathname === "/portal" && activePortalTab === "certificates" ? "active" : ""}`}
                        onClick={() => handleStudentTabNav("certificates")}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <circle cx="12" cy="8" r="6"></circle>
                          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"></path>
                        </svg>
                        <span>My Certificate</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        className={`nav-profile-dropdown-item ${pathname === "/portal/refund" ? "active" : ""}`}
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setIsOpen(false);
                          router.push("/portal/refund");
                        }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path>
                          <path d="M3 3v5h5"></path>
                        </svg>
                        <span>Refund Payment</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        className={`nav-profile-dropdown-item ${pathname === "/portal" && activePortalTab === "support" ? "active" : ""}`}
                        onClick={() => handleStudentTabNav("support")}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                        </svg>
                        <span>Support Desk</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        className={`nav-profile-dropdown-item ${pathname === "/feedback" ? "active" : ""}`}
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setIsOpen(false);
                          router.push("/feedback");
                        }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                          <polyline points="14 2 14 8 20 8"></polyline>
                          <line x1="16" y1="13" x2="8" y2="13"></line>
                          <line x1="16" y1="17" x2="8" y2="17"></line>
                        </svg>
                        <span>Feedback Form</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        className={`nav-profile-dropdown-item ${pathname === "/reviews" ? "active" : ""}`}
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setIsOpen(false);
                          router.push("/reviews");
                        }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                        </svg>
                        <span>Community Reviews</span>
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="nav-login"
                  style={{ cursor: "pointer", border: "none", fontFamily: "inherit" }}
                >
                  LOGOUT
                </button>
              </li>
            </ul>
          ) : (
            <ul className={`nav-links ${isOpen ? "open" : ""}`} id="navLinks">
              <li>
                <Link href="/" className={pathname === "/" ? "active-link" : ""}>
                  HOME
                </Link>
              </li>
              <li>
                <Link href="/about" className={pathname === "/about" ? "active-link" : ""}>
                  ABOUT US
                </Link>
              </li>
              <li>
                <Link href="/events-hub" className={pathname === "/events-hub" || pathname === "/activities-hub" ? "active-link" : ""}>
                  EVENTS HUB
                </Link>
              </li>
              <li>
                <Link href="/collaboration" className={pathname === "/collaboration" ? "active-link" : ""}>
                  COLLABORATION
                </Link>
              </li>
              <li>
                <Link href="/contact" className={pathname === "/contact" ? "active-link" : ""}>
                  CONTACT
                </Link>
              </li>
              <li>
                <Link href="/login" className={`nav-login ${pathname === "/login" ? "active-link" : ""}`}>
                  LOGIN
                </Link>
              </li>
            </ul>
          )}

          <button
            className="menu-toggle"
            id="menuToggle"
            aria-label="Menu"
            onClick={() => setIsOpen((prev) => !prev)}
          >
            {isOpen ? "\u2715" : "\u2630"}
          </button>
        </div>
      </nav>

      {/* ── CENTERED SUPPORT QUERY MODAL (BLURRED BACKDROP) ── */}
      {isStudentMode && supportModalOpen && (
        <div
          onClick={() => setSupportModalOpen(false)}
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
            padding: "18px",
          }}
        >
          <div
            className="modal-animate-in"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: "24px",
              border: "1.5px solid #e2e8f0",
              maxWidth: "520px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "28px",
              boxShadow: "0 24px 64px rgba(15, 23, 42, 0.35)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "18px" }}>
              <div>
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#7C3AED", letterSpacing: "0.8px", textTransform: "uppercase" }}>
                  UGHAM PARTICIPANT SUPPORT
                </span>
                <h3 style={{ fontSize: "21px", fontWeight: 900, color: "#0f172a", margin: "4px 0 0" }}>
                  Submit a Support Query
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSupportModalOpen(false)}
                aria-label="Close Support Modal"
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "50%",
                  border: "1px solid #e2e8f0",
                  background: "#f8fafc",
                  color: "#475569",
                  fontSize: "16px",
                  fontWeight: 800,
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                ×
              </button>
            </div>

            {supportSuccessTicket && (
              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: "12px",
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  color: "#065f46",
                  fontSize: "13px",
                  fontWeight: 700,
                  marginBottom: "16px",
                }}
              >
                Query submitted successfully! Ticket ID:{" "}
                <strong style={{ color: "#047857" }}>{supportSuccessTicket.id}</strong>. Our admin team will review and solve it shortly.
              </div>
            )}

            {supportError && (
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: "10px",
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#dc2626",
                  fontSize: "13px",
                  fontWeight: 700,
                  marginBottom: "14px",
                }}
              >
                {supportError}
              </div>
            )}

            <form onSubmit={handleSubmitSupportQuery} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ fontSize: "11.5px", fontWeight: 800, color: "#334155", display: "block", marginBottom: "6px", textTransform: "uppercase" }}>
                  Category
                </label>
                <CustomSelect
                  options={SUPPORT_CATEGORY_OPTIONS}
                  value={supportCategory}
                  onChange={setSupportCategory}
                />
              </div>

              <div>
                <label style={{ fontSize: "11.5px", fontWeight: 800, color: "#334155", display: "block", marginBottom: "6px", textTransform: "uppercase" }}>
                  Query Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Need help updating Round 1 Drive link"
                  value={supportTitle}
                  onChange={(e) => setSupportTitle(e.target.value)}
                  style={{
                    width: "100%",
                    height: "44px",
                    padding: "10px 14px",
                    borderRadius: "10px",
                    border: "1.5px solid #cbd5e1",
                    fontSize: "14px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: "11.5px", fontWeight: 800, color: "#334155", display: "block", marginBottom: "6px", textTransform: "uppercase" }}>
                  Query Description / Message *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Describe your question or issue clearly..."
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1.5px solid #cbd5e1",
                    fontSize: "14px",
                    outline: "none",
                    resize: "vertical",
                    boxSizing: "border-box",
                    fontFamily: "inherit",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={submittingSupport}
                className="glacier-btn"
                style={{
                  width: "100%",
                  padding: "13px 16px",
                  borderRadius: "12px",
                  background: "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)",
                  border: "1.5px solid transparent",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 800,
                  cursor: submittingSupport ? "wait" : "pointer",
                  marginTop: "4px",
                }}
              >
                {submittingSupport ? "Sending Query to Admin..." : "Submit Support Query →"}
              </button>
            </form>

            {mySupportTickets.length > 0 && (
              <div style={{ marginTop: "22px", paddingTop: "18px", borderTop: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", marginBottom: "10px" }}>
                  Your Recent Support Tickets ({mySupportTickets.length})
                </div>
                <div style={{ maxHeight: "170px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px" }}>
                  {mySupportTickets.map((t) => (
                    <div
                      key={t.id}
                      style={{
                        padding: "10px 12px",
                        borderRadius: "10px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {t.title}
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          {t.id} • {new Date(t.createdAt).toLocaleDateString("en-IN")}
                        </div>
                      </div>
                      <span
                        style={{
                          flexShrink: 0,
                          fontSize: "11px",
                          fontWeight: 800,
                          padding: "3px 9px",
                          borderRadius: "999px",
                          background: t.status === "solved" ? "#ecfdf5" : "#fef3c7",
                          color: t.status === "solved" ? "#059669" : "#b45309",
                          border: t.status === "solved" ? "1px solid #a7f3d0" : "1px solid #fde68a",
                          textTransform: "uppercase",
                        }}
                      >
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
