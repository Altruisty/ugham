"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Script from "next/script";
import CustomSelect from "@/components/CustomSelect";
import { UghamLoader } from "@/components/UghamLoader";
import type { EventEditionRecord } from "@/lib/editions";

const SHEPITCH_DOMAINS = [
  "AI",
  "SAAS",
  "EDUTECH",
  "HEALTHCARE",
  "FINTECH",
  "AGRITECH",
  "IOT",
  "MECHANICAL",
  "CYBER SECURITY",
  "OPEN INNOVATION",
];

const HACKPICK_DOMAINS = [
  "AI & ML",
  "Cloud Computing",
  "FinTech",
  "SAAS",
  "Cybersecurity",
  "Open Innovation",
];

const YEAR_OPTIONS = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "Final Year",
  "Postgraduate / Research",
];

const FALLBACK_HACKPICK: EventEditionRecord = {
  slug: "hackpick",
  series: "hackpick",
  editionNumber: 1,
  title: "HackPick Chennai Edition",
  badgeText: "NATIONAL LEVEL INDUSTRY PROBLEM SOLVING HACKATHON",
  tagline: "IDEATE. DESIGN. BUILD. GET HIRED.",
  description:
    "National-level industry problem-solving hackathon bridging academic knowledge and real-world prototypes.",
  status: "active",
  pricingMode: "flat_team",
  feeAmount: 299,
  teamSizeMin: 2,
  teamSizeMax: 3,
  tracks: ["AI & ML", "Cloud Computing", "FinTech", "SAAS", "Cybersecurity", "Open Innovation"],
  domains: HACKPICK_DOMAINS,
  whatsappLink: "https://chat.whatsapp.com/invite/ugham-hackpick-2026",
  scheduleNote: "Dec 8, 2026 – Jan 15, 2027 • Grand Finale Feb 27, 2027",
  rounds: [],
  createdAt: "",
};

function RegisterContent() {
  const searchParams = useSearchParams();
  const queryEvent = searchParams.get("event") || "";
  const queryDomain = searchParams.get("domain") || "";

  const [liveEditions, setLiveEditions] = useState<EventEditionRecord[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>(queryEvent || "hackpick");
  const [isRazorpayTestMode, setIsRazorpayTestMode] = useState(false);

  // ShePitch specific
  const [shepitchTrack, setShepitchTrack] = useState<"Business Pitch" | "Innovation Pitch">("Innovation Pitch");
  const [shepitchTeamSize, setShepitchTeamSize] = useState<number>(3);
  const [shepitchDomain, setShepitchDomain] = useState<string>(queryDomain || "AI");

  // HackPick specific
  const [hackpickTeamSize, setHackpickTeamSize] = useState<number>(2);
  const [hackpickDomain, setHackpickDomain] = useState<string>(queryDomain || "AI & ML");
  const [hackpickTeamCategory, setHackpickTeamCategory] = useState<"Regular Team" | "Women's Only Team">("Regular Team");

  // Common Fields
  const [teamName, setTeamName] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("3rd Year");
  const [department, setDepartment] = useState("");

  // Leader & Members details
  const [leaderName, setLeaderName] = useState("");
  const [leaderEmail, setLeaderEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [member2Name, setMember2Name] = useState("");
  const [member2Email, setMember2Email] = useState("");
  const [member3Name, setMember3Name] = useState("");
  const [member3Email, setMember3Email] = useState("");
  const [member4Name, setMember4Name] = useState("");
  const [member4Email, setMember4Email] = useState("");

  const [customTrack, setCustomTrack] = useState<string>("");
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>({});
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [processingStep, setProcessingStep] = useState(0);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [registrationResult, setRegistrationResult] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/events/editions")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.editions)) {
          setLiveEditions(data.editions);
          const activeOnes = data.editions.filter((e: EventEditionRecord) => e.status === "active");
          if (queryEvent && activeOnes.some((e: EventEditionRecord) => e.slug === queryEvent)) {
            setSelectedEvent(queryEvent);
          } else if (activeOnes.length > 0 && !activeOnes.some((e: EventEditionRecord) => e.slug === selectedEvent)) {
            setSelectedEvent(activeOnes[0].slug);
          }
        }
      })
      .catch(() => {});

    fetch("/api/razorpay/order")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setIsRazorpayTestMode(Boolean(data.isTestMode));
      })
      .catch(() => {});
  }, [queryEvent]);

  const activeEditionsList = useMemo(() => {
    const active = liveEditions.filter((ed) => ed.status === "active");
    return active.length > 0 ? active : [FALLBACK_HACKPICK];
  }, [liveEditions]);

  const currentEdition = useMemo(
    () => activeEditionsList.find((ed) => ed.slug === selectedEvent) || activeEditionsList[0],
    [activeEditionsList, selectedEvent]
  );

  const isCurrentEditionClosed = Boolean(
    currentEdition && (currentEdition.status !== "active" || currentEdition.registrationClosed)
  );

  const isShepitch =
    currentEdition?.series === "shepitch_chennai" ||
    currentEdition?.series === "shepitch_coimbatore" ||
    currentEdition?.slug.includes("shepitch");
  const isCustomEdition =
    currentEdition?.slug !== "shepitch_chennai" &&
    currentEdition?.slug !== "hackpick" &&
    currentEdition?.slug !== "shepitch_coimbatore";

  const accentHex = isShepitch ? "#9333EA" : "#2563EB";
  const accentGrad = isShepitch
    ? "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)"
    : "linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)";

  const isDomainRequired = currentEdition?.metadata?.requireDomain !== false;
  const currentTeamSize = Math.min(
    currentEdition?.teamSizeMax ?? (isShepitch ? 4 : 3),
    Math.max(
      currentEdition?.teamSizeMin ?? (isShepitch ? 3 : 2),
      isShepitch ? shepitchTeamSize : hackpickTeamSize
    )
  );
  const currentDomain = isShepitch ? shepitchDomain : hackpickDomain;
  const activeCustomFields = useMemo(
    () => currentEdition?.metadata?.customFields || [],
    [currentEdition]
  );

  const totalAmount = useMemo(() => {
    const fee = currentEdition?.feeAmount ?? (isShepitch ? 99 : 299);
    const mode = currentEdition?.pricingMode ?? (isShepitch ? "per_member" : "flat_team");
    return mode === "per_member" ? currentTeamSize * fee : fee;
  }, [currentEdition, isShepitch, currentTeamSize]);

  // Validations
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneClean = mobileNumber.trim().replace(/[\s\-\+]/g, "");

  const isTeamNameValid = teamName.trim().length >= 2;
  const effectiveCollegeName = collegeName.trim();
  const isCollegeValid = effectiveCollegeName.length >= 2;
  const isDepartmentValid = department.trim().length >= 2;
  const isLeaderNameValid = leaderName.trim().length >= 2;
  const isLeaderEmailValid = emailRegex.test(leaderEmail.trim());
  const isMobileValid = phoneClean.length >= 10 && phoneClean.length <= 13;
  // Only Member 1 (Team Leader) is mandatory; Member 2 & Member 3 are optional
  const hasM2 = member2Name.trim().length > 0 || member2Email.trim().length > 0;
  const isMember2NameValid = !hasM2 || member2Name.trim().length >= 2;
  const isMember2EmailValid = !hasM2 || emailRegex.test(member2Email.trim());
  const hasM3 = currentTeamSize >= 3 && (member3Name.trim().length > 0 || member3Email.trim().length > 0);
  const isMember3NameValid = !hasM3 || member3Name.trim().length >= 2;
  const isMember3EmailValid = !hasM3 || emailRegex.test(member3Email.trim());
  const isMember4NameValid = !(currentTeamSize >= 4) || member4Name.trim().length >= 2;
  const isMember4EmailValid = !(currentTeamSize >= 4) || emailRegex.test(member4Email.trim());

  const validationErrors = useMemo(() => {
    const errors: string[] = [];
    if (!isTeamNameValid) errors.push("Team Name");
    if (!isCollegeValid) errors.push("College / Institution");
    if (!isDepartmentValid) errors.push("Department / Branch");
    if (isDomainRequired && !currentDomain) errors.push("Domain Selection");
    if (!isLeaderNameValid) errors.push("Leader Name");
    if (!isLeaderEmailValid) errors.push("Valid Leader Email");
    if (!isMobileValid) errors.push("Valid 10-digit WhatsApp Number");
    if (!isMember2NameValid) errors.push("Member 2 Name");
    if (!isMember2EmailValid) errors.push("Valid Member 2 Email");
    if (currentTeamSize >= 3) {
      if (!isMember3NameValid) errors.push("Member 3 Name");
      if (!isMember3EmailValid) errors.push("Valid Member 3 Email");
    }
    if (currentTeamSize >= 4) {
      if (!isMember4NameValid) errors.push("Member 4 Name");
      if (!isMember4EmailValid) errors.push("Valid Member 4 Email");
    }
    for (const cf of activeCustomFields) {
      if (cf.required && !(customFieldValues[cf.id] || "").trim()) {
        errors.push(cf.label);
      }
    }
    return errors;
  }, [
    isTeamNameValid,
    isCollegeValid,
    isDepartmentValid,
    isDomainRequired,
    currentDomain,
    isLeaderNameValid,
    isLeaderEmailValid,
    isMobileValid,
    isMember2NameValid,
    isMember2EmailValid,
    currentTeamSize,
    isMember3NameValid,
    isMember3EmailValid,
    isMember4NameValid,
    isMember4EmailValid,
    activeCustomFields,
    customFieldValues,
  ]);

  const isFormValid = validationErrors.length === 0;

  const executeBackendRegistration = async (payment: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => {
    if (!isFormValid || isCurrentEditionClosed) return;
    setErrorMessage("");

    const membersList: Array<{ name: string; email: string; role: string }> = [];
    if (member2Name.trim() && member2Email.trim()) {
      membersList.push({ name: member2Name.trim(), email: member2Email.trim(), role: "Member" });
    }
    if (currentTeamSize >= 3 && member3Name.trim() && member3Email.trim()) {
      membersList.push({ name: member3Name.trim(), email: member3Email.trim(), role: "Member" });
    }
    if (currentTeamSize >= 4) {
      membersList.push({ name: member4Name.trim(), email: member4Email.trim(), role: "Member" });
    }

    setIsProcessingPayment(true);
    setProcessingStep(1);
    const step1Timer = setTimeout(() => setProcessingStep(2), 1000);
    const step2Timer = setTimeout(() => setProcessingStep(3), 2000);

    const effectiveTrack = isCustomEdition
      ? customTrack || currentEdition?.tracks?.[0] || undefined
      : isShepitch
      ? shepitchTrack
      : undefined;

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventName: currentEdition.slug,
          track: effectiveTrack,
          teamCategory: isShepitch ? undefined : hackpickTeamCategory,
          domain: isDomainRequired ? currentDomain : "Open Track",
          teamName: teamName.trim(),
          leaderName: leaderName.trim(),
          leaderEmail: leaderEmail.trim(),
          mobile: mobileNumber.trim(),
          collegeName: effectiveCollegeName,
          yearOfStudy,
          department: department.trim(),
          teamSize: currentTeamSize,
          members: membersList,
          customFields: customFieldValues,
          paymentId: payment.razorpay_payment_id,
          razorpay_order_id: payment.razorpay_order_id,
          razorpay_payment_id: payment.razorpay_payment_id,
          razorpay_signature: payment.razorpay_signature,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed");

      setTimeout(() => {
        setIsProcessingPayment(false);
        setRegistrationResult(data);
        setShowSuccessModal(true);
      }, 3000);
    } catch (err: any) {
      clearTimeout(step1Timer);
      clearTimeout(step2Timer);
      setIsProcessingPayment(false);
      setErrorMessage(err.message || "Failed to submit registration");
    }
  };

  const handlePayAndRegister = async () => {
    if (!isFormValid || isCurrentEditionClosed) return;
    setErrorMessage("");

    const loadRazorpaySdk = (): Promise<boolean> => {
      return new Promise((resolve) => {
        if (typeof window !== "undefined" && (window as any).Razorpay) {
          resolve(true);
          return;
        }
        const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
        if (existing) {
          existing.addEventListener("load", () => resolve(true));
          existing.addEventListener("error", () => resolve(false));
          setTimeout(() => resolve(Boolean((window as any).Razorpay)), 2500);
          return;
        }
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
      });
    };

    try {
      const membersDraft: Array<{ name: string; email: string; role: string }> = [];
      if (member2Name.trim() && member2Email.trim()) {
        membersDraft.push({ name: member2Name.trim(), email: member2Email.trim(), role: "Member" });
      }
      if (currentTeamSize >= 3 && member3Name.trim() && member3Email.trim()) {
        membersDraft.push({ name: member3Name.trim(), email: member3Email.trim(), role: "Member" });
      }
      if (currentTeamSize >= 4 && member4Name.trim() && member4Email.trim()) {
        membersDraft.push({ name: member4Name.trim(), email: member4Email.trim(), role: "Member" });
      }
      const effectiveTrackDraft = isCustomEdition
        ? customTrack || currentEdition?.tracks?.[0] || undefined
        : isShepitch
        ? shepitchTrack
        : undefined;

      const orderRes = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventName: currentEdition.slug,
          teamSize: currentTeamSize,
          registrationDraft: {
            track: effectiveTrackDraft,
            teamCategory: isShepitch ? undefined : hackpickTeamCategory,
            domain: isDomainRequired ? currentDomain : "Open Track",
            teamName: teamName.trim(),
            leaderName: leaderName.trim(),
            leaderEmail: leaderEmail.trim(),
            mobile: mobileNumber.trim(),
            collegeName: effectiveCollegeName,
            yearOfStudy,
            department: department.trim(),
            teamSize: currentTeamSize,
            members: membersDraft,
            customFields: customFieldValues,
          },
        }),
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok || !orderData.success || !orderData.keyId) {
        setErrorMessage(orderData.error || "Unable to initialize Razorpay payment gateway. Please try again.");
        return;
      }

      const sdkLoaded = await loadRazorpaySdk();
      if (!sdkLoaded || typeof window === "undefined" || !(window as any).Razorpay) {
        setErrorMessage("Razorpay Checkout SDK could not be loaded. Please check your internet connection.");
        return;
      }

      const options: any = {
        key: orderData.keyId,
        amount: orderData.amount || totalAmount * 100,
        currency: orderData.currency || "INR",
        name: "UGHAM INNOVATION",
        description: `${currentEdition.title} Registration - Team ${teamName}`,
        image: "/assets/img/logo.png",
        ...(orderData.orderId ? { order_id: orderData.orderId } : {}),
        handler: function (response: any) {
          if (
            response?.razorpay_payment_id &&
            response?.razorpay_order_id &&
            response?.razorpay_signature
          ) {
            executeBackendRegistration({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
          } else {
            setErrorMessage("Payment verification returned incomplete Razorpay credentials.");
          }
        },
        prefill: {
          name: leaderName,
          email: leaderEmail,
          contact: mobileNumber,
        },
        theme: { color: accentHex },
        modal: {
          ondismiss: function () {
            setErrorMessage("Payment was cancelled. Complete Razorpay payment to receive your credentials.");
          },
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        setErrorMessage(response?.error?.description || "Payment failed. Please retry.");
      });
      rzp.open();
    } catch (err: any) {
      setErrorMessage(err.message || "Payment gateway connection error.");
    }
  };

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const teamSizeOptions = useMemo(() => {
    const minS = currentEdition?.teamSizeMin ?? (isShepitch ? 3 : 2);
    const maxS = currentEdition?.teamSizeMax ?? (isShepitch ? 4 : 3);
    const fee = currentEdition?.feeAmount ?? (isShepitch ? 99 : 299);
    const mode = currentEdition?.pricingMode ?? (isShepitch ? "per_member" : "flat_team");
    const opts = [];
    for (let s = minS; s <= maxS; s++) {
      opts.push({
        value: String(s),
        label: mode === "per_member" ? `${s} Members (₹${s * fee} total)` : `${s} Members (₹${fee} flat)`,
        badge: mode === "per_member" ? `₹${fee} / member` : "Flat Squad",
      });
    }
    return opts;
  }, [currentEdition, isShepitch]);

  const domainOptions = (
    currentEdition?.domains && currentEdition.domains.length > 0
      ? currentEdition.domains
      : isShepitch
      ? SHEPITCH_DOMAINS
      : HACKPICK_DOMAINS
  ).map((d) => ({ value: d, label: d }));

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />

      <section
        className="register-page-section"
        style={{
          padding: "140px 0 110px",
          background: isShepitch
            ? "radial-gradient(circle at 50% 0%, rgba(192,38,211,0.08) 0%, #f8fafc 45%, #ffffff 100%)"
            : "radial-gradient(circle at 50% 0%, rgba(37,99,235,0.08) 0%, #f8fafc 45%, #ffffff 100%)",
          minHeight: "100vh",
          boxSizing: "border-box",
        }}
      >
        <div className="container" style={{ maxWidth: "960px", padding: "0 18px" }}>
          <div style={{ marginBottom: "24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <Link
              href="/events-hub"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "9px 16px",
                borderRadius: "10px",
                background: "#ffffff",
                border: "1.5px solid #e2e8f0",
                color: "#334155",
                fontSize: "13px",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              ← Back to Events Hub
            </Link>
            <span
              className="register-top-event-pill"
              style={{
                fontSize: "11.5px",
                fontWeight: 800,
                padding: "6px 14px",
                borderRadius: "999px",
                background: accentGrad,
                color: "#ffffff",
                letterSpacing: "0.7px",
                textTransform: "uppercase",
              }}
            >
              {currentEdition?.title || "Event Registration"}
            </span>
          </div>

          <div className="text-center" style={{ marginBottom: "28px" }}>
            <h1 className="section-title" style={{ marginBottom: "10px" }}>
              Register Your Team
            </h1>
            <p style={{ color: "var(--muted)", margin: "0 auto", fontSize: "15.5px", maxWidth: "600px", lineHeight: 1.6 }}>
              Selected Event: <strong style={{ color: accentHex }}>{currentEdition?.title}</strong>. Enter your team details below to complete registration and receive portal access.
            </p>
          </div>

          <div className="hub-form-card">
            {currentEdition?.metadata?.regNotificationText && (
              <div
                style={{
                  padding: "14px 18px",
                  borderRadius: "14px",
                  background: isShepitch ? "rgba(192,38,211,0.08)" : "rgba(37,99,235,0.08)",
                  border: `1.5px solid ${isShepitch ? "rgba(192,38,211,0.25)" : "rgba(37,99,235,0.25)"}`,
                  color: "#0f172a",
                  marginBottom: "22px",
                  fontWeight: 700,
                  fontSize: "13.5px",
                }}
              >
                {currentEdition.metadata.regNotificationText}
              </div>
            )}

            {errorMessage && (
              <div
                style={{
                  padding: "16px 20px",
                  borderRadius: "14px",
                  background: "rgba(239, 68, 68, 0.08)",
                  border: "1.5px solid rgba(239, 68, 68, 0.25)",
                  color: "#dc2626",
                  marginBottom: "24px",
                  fontWeight: 700,
                  fontSize: "14px",
                }}
              >
                {errorMessage}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handlePayAndRegister();
              }}
            >
              {/* Section 1: Specifications */}
              <div style={{ marginBottom: "38px" }}>
                <div className="hub-section-heading">
                  <div className="hub-section-num" style={{ background: accentGrad }}>1</div>
                  <div>
                    <h3 className="hub-section-title">{currentEdition?.title} Details</h3>
                    <p className="hub-section-subtitle">Select your team category, team size, and problem domain.</p>
                  </div>
                </div>

                {isShepitch && !isCustomEdition && (
                  <div className="hub-field">
                    <label className="hub-label">Competition Track <span className="req-star">*</span></label>
                    <div className="hub-grid-2" style={{ gap: "16px", marginTop: "8px" }}>
                      {(["Business Pitch", "Innovation Pitch"] as const).map((trk) => (
                        <div
                          key={trk}
                          className={`hub-track-card ${shepitchTrack === trk ? "active" : ""}`}
                          onClick={() => setShepitchTrack(trk)}
                        >
                          <div className="hub-track-body">
                            <div className="hub-track-header">
                              <strong className="hub-track-title">{trk}</strong>
                              <span className="hub-track-badge">{trk === "Business Pitch" ? "Startup / Idea" : "Tech / Prototype"}</span>
                            </div>
                            <span className="hub-track-desc">
                              {trk === "Business Pitch"
                                ? "Business concepts, market opportunity & revenue strategy"
                                : "Technology-driven project, prototype or working model"}
                            </span>
                          </div>
                          <div className="hub-radio-indicator">
                            {shepitchTrack === trk && <div className="hub-radio-dot" />}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {!isShepitch && (currentEdition?.metadata?.enableWomensCategory !== false) && (
                  <div className="hub-field" style={{ marginBottom: "20px" }}>
                    <label className="hub-label">Team Category <span className="req-star">*</span></label>
                    <div className="hub-grid-2" style={{ gap: "14px", marginTop: "8px" }}>
                      {([
                        {
                          key: "Regular Team" as const,
                          title: "Regular Team",
                          badge: "Open Category",
                          desc: "Mixed or open student squads competing across the national prize pool & internships.",
                          activeBorder: "#2563EB",
                          activeBg: "rgba(37, 99, 235, 0.06)",
                          badgeColor: "#2563EB",
                        },
                        {
                          key: "Women's Only Team" as const,
                          title: "Women's Only Team",
                          badge: "Special Top 3 Prize Pool",
                          desc: "All-women squads eligible for both General Awards + Dedicated Top 3 Women's ₹5,000 Cash & Internships.",
                          activeBorder: "#EC4899",
                          activeBg: "rgba(236, 72, 153, 0.07)",
                          badgeColor: "#DB2777",
                        },
                      ]).map((cat) => {
                        const isActive = hackpickTeamCategory === cat.key;
                        return (
                          <div
                            key={cat.key}
                            onClick={() => setHackpickTeamCategory(cat.key)}
                            style={{
                              cursor: "pointer",
                              padding: "16px 18px",
                              borderRadius: "16px",
                              border: isActive ? `2px solid ${cat.activeBorder}` : "1.5px solid #e2e8f0",
                              background: isActive ? cat.activeBg : "#ffffff",
                              display: "flex",
                              alignItems: "flex-start",
                              justifyContent: "space-between",
                              gap: "12px",
                              transition: "all 0.2s ease",
                            }}
                          >
                            <div>
                              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "6px" }}>
                                <strong style={{ fontSize: "14.5px", color: "#0f172a" }}>{cat.title}</strong>
                                <span
                                  style={{
                                    fontSize: "10px",
                                    fontWeight: 800,
                                    padding: "3px 8px",
                                    borderRadius: "999px",
                                    background: isActive ? cat.badgeColor : "#f1f5f9",
                                    color: isActive ? "#ffffff" : "#64748b",
                                    textTransform: "uppercase",
                                  }}
                                >
                                  {cat.badge}
                                </span>
                              </div>
                              <span style={{ fontSize: "12.5px", color: "#475569", lineHeight: 1.5, display: "block" }}>
                                {cat.desc}
                              </span>
                            </div>
                            <div
                              style={{
                                width: "20px",
                                height: "20px",
                                borderRadius: "50%",
                                border: `2px solid ${isActive ? cat.activeBorder : "#cbd5e1"}`,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                                marginTop: "2px",
                              }}
                            >
                              {isActive && (
                                <div
                                  style={{
                                    width: "10px",
                                    height: "10px",
                                    borderRadius: "50%",
                                    background: cat.activeBorder,
                                  }}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isCustomEdition && currentEdition?.tracks && currentEdition.tracks.length > 0 && (
                  <div className="hub-field" style={{ marginTop: "8px" }}>
                    <label className="hub-label">Competition Category / Track <span className="req-star">*</span></label>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "6px" }}>
                      {currentEdition.tracks.map((tr) => {
                        const chosen = (customTrack || currentEdition.tracks?.[0]) === tr;
                        return (
                          <button
                            key={tr}
                            type="button"
                            onClick={() => setCustomTrack(tr)}
                            style={{
                              padding: "10px 16px",
                              borderRadius: "10px",
                              border: chosen ? `2px solid ${accentHex}` : "1.5px solid #cbd5e1",
                              background: chosen ? (isShepitch ? "rgba(124,58,237,0.1)" : "rgba(37,99,235,0.1)") : "#ffffff",
                              color: chosen ? accentHex : "#334155",
                              fontSize: "13px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            {chosen ? "✓ " : ""}{tr}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="hub-grid-2" style={{ gap: "20px" }}>
                  <div className="hub-field" style={{ marginBottom: 0 }}>
                    <label className="hub-label">Squad Size <span className="req-star">*</span></label>
                    <CustomSelect
                      options={teamSizeOptions}
                      value={currentTeamSize.toString()}
                      onChange={(val) => {
                        const parsed = parseInt(val, 10);
                        if (isShepitch) setShepitchTeamSize(parsed);
                        else setHackpickTeamSize(parsed);
                      }}
                    />
                  </div>
                  {isDomainRequired && (
                    <div className="hub-field" style={{ marginBottom: 0 }}>
                      <label className="hub-label">Domain Category <span className="req-star">*</span></label>
                      <CustomSelect
                        options={domainOptions}
                        value={currentDomain}
                        onChange={(val) => {
                          if (isShepitch) setShepitchDomain(val);
                          else setHackpickDomain(val);
                        }}
                        searchable
                      />
                    </div>
                  )}
                </div>

                {isDomainRequired && (
                  <div style={{ marginTop: "16px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                      Select Problem Statement Domain:
                    </span>
                    <div className="hub-domain-chips">
                      {domainOptions.map((d) => {
                        const isSel = currentDomain === d.value;
                        return (
                          <div
                            key={d.value}
                            className={`hub-domain-chip ${isSel ? "active" : ""}`}
                            style={isSel ? { background: accentGrad, borderColor: "transparent", color: "#ffffff" } : undefined}
                            onClick={() => (isShepitch ? setShepitchDomain(d.value) : setHackpickDomain(d.value))}
                          >
                            {isSel && "✓ "}
                            <span>{d.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2: Team & College */}
              <div style={{ marginBottom: "38px" }}>
                <div className="hub-section-heading">
                  <div className="hub-section-num" style={{ background: accentGrad }}>2</div>
                  <div>
                    <h3 className="hub-section-title">Team &amp; College Information</h3>
                    <p className="hub-section-subtitle">Official team identity for participation certificates &amp; portal login.</p>
                  </div>
                </div>

                <div className="hub-grid-2" style={{ gap: "20px" }}>
                  <div className="hub-field">
                    <label className="hub-label">Team Name <span className="req-star">*</span></label>
                    <input
                      type="text"
                      className="hub-input"
                      placeholder="e.g. NexusNova"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="hub-field">
                    <label className="hub-label">College / Institution <span className="req-star">*</span></label>
                    <input
                      type="text"
                      className="hub-input"
                      placeholder="Enter your full college / university name"
                      value={collegeName}
                      onChange={(e) => setCollegeName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="hub-grid-2" style={{ gap: "20px" }}>
                  <div className="hub-field" style={{ marginBottom: 0 }}>
                    <label className="hub-label">Year of Study <span className="req-star">*</span></label>
                    <CustomSelect options={YEAR_OPTIONS} value={yearOfStudy} onChange={(val) => setYearOfStudy(val)} />
                  </div>
                  <div className="hub-field" style={{ marginBottom: 0 }}>
                    <label className="hub-label">Department / Branch <span className="req-star">*</span></label>
                    <input
                      type="text"
                      className="hub-input"
                      placeholder="e.g. Computer Science / AI & DS"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {activeCustomFields.length > 0 && (
                  <div className="hub-grid-2" style={{ gap: "20px", marginTop: "20px" }}>
                    {activeCustomFields.map((cf) => {
                      const val = customFieldValues[cf.id] || "";
                      return (
                        <div key={cf.id} className="hub-field" style={{ marginBottom: 0 }}>
                          <label className="hub-label">
                            {cf.label} {cf.required && <span className="req-star">*</span>}
                          </label>
                          {cf.type === "select" ? (
                            <CustomSelect
                              options={(cf.options || []).map((o) => ({ value: o, label: o }))}
                              value={val || (cf.options?.[0] || "")}
                              onChange={(v) => setCustomFieldValues((prev) => ({ ...prev, [cf.id]: v }))}
                            />
                          ) : (
                            <input
                              type={cf.type || "text"}
                              className="hub-input"
                              placeholder={cf.placeholder || `Enter ${cf.label}`}
                              value={val}
                              onChange={(e) => setCustomFieldValues((prev) => ({ ...prev, [cf.id]: e.target.value }))}
                              required={cf.required}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Section 3: Participant Squad */}
              <div style={{ marginBottom: "38px" }}>
                <div className="hub-section-heading">
                  <div className="hub-section-num" style={{ background: accentGrad }}>3</div>
                  <div>
                    <h3 className="hub-section-title">Team Members</h3>
                    <p className="hub-section-subtitle">Each member will receive their own login credentials by email right after registration.</p>
                  </div>
                </div>

                {/* Leader */}
                <div className="hub-member-box leader-box">
                  <div className="hub-member-header">
                    <div>
                      <div className="hub-member-title">01. TEAM LEADER (PRIMARY CONTACT)</div>
                      <div className="hub-member-subtitle">Receives payment confirmation &amp; portal login</div>
                    </div>
                    <span className="hub-role-tag leader">Leader</span>
                  </div>
                  <div className="hub-grid-3">
                    <div className="hub-field" style={{ marginBottom: 0 }}>
                      <label className="hub-label">Leader Full Name <span className="req-star">*</span></label>
                      <input type="text" className="hub-input" placeholder="e.g. Aisha Sharma" value={leaderName} onChange={(e) => setLeaderName(e.target.value)} required />
                    </div>
                    <div className="hub-field" style={{ marginBottom: 0 }}>
                      <label className="hub-label">Leader Email <span className="req-star">*</span></label>
                      <input type="email" className="hub-input" placeholder="aisha@example.com" value={leaderEmail} onChange={(e) => setLeaderEmail(e.target.value)} required />
                    </div>
                    <div className="hub-field" style={{ marginBottom: 0 }}>
                      <label className="hub-label">WhatsApp Contact <span className="req-star">*</span></label>
                      <input type="tel" className="hub-input" placeholder="10-digit number" value={mobileNumber} onChange={(e) => setMobileNumber(e.target.value)} required />
                    </div>
                  </div>
                </div>

                {/* Member 2 (Optional) */}
                <div className="hub-member-box">
                  <div className="hub-member-header">
                    <div>
                      <div className="hub-member-title">02. SQUAD MEMBER 2 (OPTIONAL)</div>
                      <div className="hub-member-subtitle">Optional — leave blank if registering solo or add teammate later</div>
                    </div>
                    <span className="hub-role-tag">Optional</span>
                  </div>
                  <div className="hub-grid-2">
                    <div className="hub-field" style={{ marginBottom: 0 }}>
                      <label className="hub-label">Member 2 Full Name</label>
                      <input type="text" className="hub-input" placeholder="e.g. Priya Patel (Optional)" value={member2Name} onChange={(e) => setMember2Name(e.target.value)} />
                    </div>
                    <div className="hub-field" style={{ marginBottom: 0 }}>
                      <label className="hub-label">Member 2 Email</label>
                      <input type="email" className="hub-input" placeholder="priya@example.com (Optional)" value={member2Email} onChange={(e) => setMember2Email(e.target.value)} />
                    </div>
                  </div>
                </div>

                {currentTeamSize >= 3 && (
                  <div className="hub-member-box">
                    <div className="hub-member-header">
                      <div>
                        <div className="hub-member-title">03. SQUAD MEMBER 3 (OPTIONAL)</div>
                        <div className="hub-member-subtitle">Optional — leave blank if not needed</div>
                      </div>
                      <span className="hub-role-tag">Optional</span>
                    </div>
                    <div className="hub-grid-2">
                      <div className="hub-field" style={{ marginBottom: 0 }}>
                        <label className="hub-label">Member 3 Full Name</label>
                        <input type="text" className="hub-input" placeholder="e.g. Sarah Khan (Optional)" value={member3Name} onChange={(e) => setMember3Name(e.target.value)} />
                      </div>
                      <div className="hub-field" style={{ marginBottom: 0 }}>
                        <label className="hub-label">Member 3 Email</label>
                        <input type="email" className="hub-input" placeholder="sarah@example.com (Optional)" value={member3Email} onChange={(e) => setMember3Email(e.target.value)} />
                      </div>
                    </div>
                  </div>
                )}

                {currentTeamSize >= 4 && (
                  <div className="hub-member-box">
                    <div className="hub-member-header">
                      <div>
                        <div className="hub-member-title">04. SQUAD MEMBER 4</div>
                        <div className="hub-member-subtitle">Portal credentials will be dispatched to this email</div>
                      </div>
                      <span className="hub-role-tag">Member</span>
                    </div>
                    <div className="hub-grid-2">
                      <div className="hub-field" style={{ marginBottom: 0 }}>
                        <label className="hub-label">Member 4 Full Name <span className="req-star">*</span></label>
                        <input type="text" className="hub-input" placeholder="e.g. Diya Nair" value={member4Name} onChange={(e) => setMember4Name(e.target.value)} required />
                      </div>
                      <div className="hub-field" style={{ marginBottom: 0 }}>
                        <label className="hub-label">Member 4 Email <span className="req-star">*</span></label>
                        <input type="email" className="hub-input" placeholder="diya@example.com" value={member4Email} onChange={(e) => setMember4Email(e.target.value)} required />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Section 4: Checkout Summary */}
              <div
                style={{
                  padding: "30px",
                  borderRadius: "24px",
                  background: isShepitch
                    ? "linear-gradient(135deg, #1d0f3a 0%, #3b0764 100%)"
                    : "linear-gradient(135deg, #0b1120 0%, #172554 100%)",
                  color: "white",
                  boxShadow: "0 20px 50px rgba(15, 23, 42, 0.35)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px", borderBottom: "1px solid rgba(255,255,255,0.12)", paddingBottom: "18px", marginBottom: "18px" }}>
                  <div>
                    <span style={{ fontSize: "11px", letterSpacing: "1.4px", textTransform: "uppercase", fontWeight: 800, color: isShepitch ? "#f472b6" : "#60a5fa", display: "block" }}>
                      REGISTRATION CHECKOUT SUMMARY
                    </span>
                    <div style={{ fontSize: "15px", color: "#e2e8f0", marginTop: "4px", fontWeight: 600 }}>
                      {currentEdition?.title} {isShepitch ? `(${shepitchTrack})` : ""} •{" "}
                      {currentEdition?.pricingMode === "per_member"
                        ? `₹${currentEdition.feeAmount} × ${currentTeamSize} members`
                        : `Flat ₹${currentEdition?.feeAmount ?? 299} / Team (${currentTeamSize} members)`}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.65)", display: "block" }}>Total Payable</span>
                    <span style={{ fontSize: "36px", fontWeight: 900, color: "#ffffff" }}>₹{totalAmount}</span>
                  </div>
                </div>

                {!isFormValid && (
                  <div style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(250,204,21,0.3)", padding: "14px 16px", borderRadius: "12px", fontSize: "12.5px", color: "#fde047", marginBottom: "18px" }}>
                    <strong>Complete required fields ({validationErrors.length} pending):</strong> {validationErrors.join(" • ")}
                  </div>
                )}

                {/* Adapted Uiverse Pay Now Button by fthisilak */}
                <button
                  type="submit"
                  disabled={!isFormValid || isProcessingPayment || isCurrentEditionClosed}
                  className="ugham-pay-btn"
                >
                  <span className="ugham-pay-text">
                    {isCurrentEditionClosed ? "Registrations Closed" : `Pay Now — ₹${totalAmount}`}
                  </span>
                  {!isCurrentEditionClosed && (
                    <div className="ugham-pay-icon-container">
                      <svg viewBox="0 0 24 24" className="ugham-pay-icon ugham-pay-card">
                        <path
                          d="M20,8H4V6H20M20,18H4V12H20M20,4H4C2.89,4 2,4.89 2,6V18C2,19.11 2.89,20 4,20H20C21.11,20 22,19.11 22,18V6C22,4.89 21.11,4 20,4Z"
                          fill="currentColor"
                        />
                      </svg>
                      <svg viewBox="0 0 24 24" className="ugham-pay-icon ugham-pay-payment">
                        <path
                          d="M2,17H22V21H2V17M6.25,7H9V6H6V3H18V6H15V7H17.75L19,17H5L6.25,7M9,10H15V8H9V10M9,13H15V11H9V13Z"
                          fill="currentColor"
                        />
                      </svg>
                      <svg viewBox="0 0 24 24" className="ugham-pay-icon ugham-pay-dollar">
                        <path
                          d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"
                          fill="currentColor"
                        />
                      </svg>
                      <svg viewBox="0 0 24 24" className="ugham-pay-icon ugham-pay-wallet ugham-pay-default-icon">
                        <path
                          d="M21,18V19A2,2 0 0,1 19,21H5C3.89,21 3,20.1 3,19V5A2,2 0 0,1 5,3H19A2,2 0 0,1 21,5V6H12C10.89,6 10,6.9 10,8V16A2,2 0 0,0 12,18M12,16H22V8H12M16,13.5A1.5,1.5 0 0,1 14.5,12A1.5,1.5 0 0,1 16,10.5A1.5,1.5 0 0,1 17.5,12A1.5,1.5 0 0,1 16,13.5Z"
                          fill="currentColor"
                        />
                      </svg>
                      <svg viewBox="0 0 24 24" className="ugham-pay-icon ugham-pay-check">
                        <path
                          d="M9,16.17L4.83,12L3.41,13.41L9,19L21,7L19.59,5.59L9,16.17Z"
                          fill="currentColor"
                        />
                      </svg>
                    </div>
                  )}
                </button>

                {isRazorpayTestMode && !isCurrentEditionClosed && (
                  <p
                    style={{
                      marginTop: "10px",
                      fontSize: "12px",
                      color: "rgba(240,249,255,0.85)",
                      textAlign: "center",
                    }}
                  >
                    Razorpay Test Mode is active — use the Pay button above to complete a signed test payment.
                  </p>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>

      {isProcessingPayment && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(248, 250, 252, 0.94)",
            backdropFilter: "blur(20px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            color: "#0f172a",
          }}
        >
          <UghamLoader label="Completing Registration & Generating Team Access..." />
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13.5px", fontWeight: 700, marginTop: "8px" }}>
            <div style={{ color: processingStep >= 1 ? "#7C3AED" : "#94a3b8" }}>1. Verifying Payment Transaction...</div>
            <div style={{ color: processingStep >= 2 ? "#7C3AED" : "#94a3b8" }}>2. Saving Team Registration...</div>
            <div style={{ color: processingStep >= 3 ? "#7C3AED" : "#94a3b8" }}>3. Creating Member Login Credentials...</div>
          </div>
        </div>
      )}

      {showSuccessModal && registrationResult && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 999999,
            background: "rgba(11, 15, 25, 0.82)",
            backdropFilter: "blur(20px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "640px",
              background: "#ffffff",
              borderRadius: "28px",
              padding: "36px 30px",
              textAlign: "center",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <span style={{ background: "rgba(16,185,129,0.12)", color: "#059669", padding: "6px 16px", borderRadius: "999px", fontSize: "12px", fontWeight: 800 }}>
              REGISTRATION ID: {registrationResult.registrationId}
            </span>
            <h2 style={{ fontSize: "26px", fontWeight: 900, marginTop: "14px", color: "#0f172a" }}>REGISTRATION CONFIRMED</h2>
            <p style={{ color: "#475569", fontSize: "14.5px", marginBottom: "20px" }}>
              Squad <strong>{registrationResult.teamName}</strong> is officially enrolled for <strong>{currentEdition?.title}</strong>.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "22px", textAlign: "left" }}>
              {registrationResult.members?.map((m: any, idx: number) => (
                <div key={idx} style={{ background: "#f8fafc", padding: "10px 14px", borderRadius: "10px", border: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", fontSize: "13px" }}>
                  <span><strong>{m.name}</strong> ({m.email})</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <code>{m.password}</code>
                    <button type="button" onClick={() => copyToClipboard(`Username: ${m.email}\nPassword: ${m.password}`, idx)} style={{ padding: "4px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#ffffff", cursor: "pointer", fontSize: "11.5px" }}>
                      {copiedIndex === idx ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
              <Link href="/login" className="btn-primary" style={{ padding: "13px 26px", textDecoration: "none" }}>
                Sign In to Student Portal →
              </Link>
              <Link href="/events-hub" className="btn-outline" style={{ padding: "13px 22px", textDecoration: "none" }}>
                Back to Events Hub
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div style={{ paddingTop: "180px", textAlign: "center" }}>Loading Registration Form...</div>}>
      <RegisterContent />
    </Suspense>
  );
}
