import { NextRequest, NextResponse } from "next/server";
import { getEventEditions } from "@/lib/editions";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = (searchParams.get("type") || "guidebook").toLowerCase();
  const eventSlug = (searchParams.get("event") || "hackpick").toLowerCase();
  const download = searchParams.get("download") === "1";

  const editions = await getEventEditions();
  const edition =
    editions.find((e) => e.slug.toLowerCase() === eventSlug) || editions[0];

  const eventTitle = edition?.title || "HACKPICK Chennai Edition";
  const isHackpick = eventTitle.toLowerCase().includes("hackpick") || eventSlug.includes("hackpick");

  let docTitle = `${eventTitle} — Official Guide Book`;
  let docSubtitle = "Complete Participant Handbook, Rules, Submission Guidelines & Evaluation Rubric";
  let sections: Array<{ heading: string; bullets: string[] }> = [];

  if (type === "brochure") {
    docTitle = `${eventTitle} — Official Event Brochure`;
    docSubtitle = edition?.tagline || "IDEATE. DESIGN. BUILD. GET HIRED.";
    sections = [
      {
        heading: "Overview & Quick Highlights",
        bullets: edition?.metadata?.quickHighlights || [
          "National-Level Hackathon • 3 Rounds of Innovation",
          "₹299 Registration Fee per Team",
          "25+ Industry Partners • 6 Domains",
          "₹1,00,000 Total Cash Prize Pool + Guaranteed Project Internship for 230 Finalists",
        ],
      },
      {
        heading: "Three-Round Structure",
        bullets: (edition?.rounds || []).map(
          (r) => `${r.title} (${r.shortDate || "Scheduled"}): ${r.description}`
        ),
      },
      {
        heading: "Prizes & Internships",
        bullets: (edition?.metadata?.prizesList || []).map(
          (p) => `${p.label}: ${p.amount} — ${p.note}`
        ),
      },
      {
        heading: "Contact & Organizers",
        bullets: [
          `Organized By: ${edition?.metadata?.organizedBy?.name || "Altruisty Innovation Private Limited"}`,
          `Phone: ${edition?.metadata?.contactInfo?.phone || "8667839838"} • Email: ${edition?.metadata?.contactInfo?.email || "info@ugham.com"}`,
        ],
      },
    ];
  } else if (type === "round1-ppt") {
    docTitle = `${eventTitle} — Round 1 Sample PPT Structure`;
    docSubtitle = "Required 8-Slide Deck Blueprint for Google Drive Submission (Set Viewer Access to Public)";
    sections = [
      {
        heading: "Recommended Slide Breakdown",
        bullets: [
          "Slide 1 — Cover Slide: Team Name, Team ID, College Name, Domain & Chosen Problem Statement ID",
          "Slide 2 — Problem Understanding: Deep-dive analysis of industry challenge & root pain points",
          "Slide 3 — Proposed Solution & USP: How your architecture uniquely solves the problem",
          "Slide 4 — Technical Architecture & Stack: Frameworks, APIs, Data Flow & Security",
          "Slide 5 — Prototype / Wireframe Blueprint: Screens, system diagrams, or edge hardware flows",
          "Slide 6 — Feasibility & Scalability: Implementation roadmap, cost efficiency & performance",
          "Slide 7 — Real-World Market Application: Adoption strategy & measurable impact",
          "Slide 8 — Team Roles & Contact Details",
        ],
      },
      {
        heading: "Drive Link Checklist",
        bullets: [
          "Upload PPTX or PDF to Google Drive.",
          "Click Share -> General Access -> 'Anyone with the link' -> Viewer.",
          "Paste the exact shareable link in Round 1 inside your Student Portal.",
        ],
      },
    ];
  } else if (type === "round2-ppt") {
    docTitle = `${eventTitle} — Round 2 Prototype Design PPT Sample`;
    docSubtitle = "Prototype Architecture + Video Presentation Walkthrough Blueprint";
    sections = [
      {
        heading: "Round 2 Required Slides",
        bullets: [
          "Slide 1 — Qualified Squad Credentials (Team ID, Domain, Mentor Notes)",
          "Slide 2 — Detailed Prototype Structure & Module Breakdown",
          "Slide 3 — UI/UX & System Interaction Screenshots / CAD / Circuit Schematics",
          "Slide 4 — Core Functional Workflows & API Benchmarks",
          "Slide 5 — Testing Validation & Security Controls",
          "Slide 6 — Offline Grand Finale Hardware/Software Readiness Checklist",
        ],
      },
      {
        heading: "Video Presentation Requirements (3–5 Minutes)",
        bullets: edition?.metadata?.round2VideoRequirements || [
          "Team intro & selected problem statement recap",
          "Screen-recorded or camera prototype demonstration",
          "Explanation of design choices, implementation steps, and impact",
          "Google Drive link must be open to view ('Anyone with the link can view')",
        ],
      },
    ];
  } else if (type === "finale-guide" || type === "finale-ppt") {
    docTitle =
      type === "finale-ppt"
        ? `${eventTitle} — Grand Finale Pitch Deck Template`
        : `${eventTitle} — Offline Grand Finale Participant Guide`;
    docSubtitle = `Top 250 Finalists Briefing • ${edition?.metadata?.calendarDate || "Feb 27, 2027"}`;
    sections = [
      {
        heading: "Check-In & Presentation Allotment",
        bullets: [
          "Carry your digital Check-In Scan ID (available in your Student Portal -> Check-In Card) along with College ID.",
          "Once venue check-in attendance is verified, your Jury Panel, Room Name, Table Number, and Presentation Time Slot unlock in your Portal.",
        ],
      },
      {
        heading: "Jury Demo & Pitch Format",
        bullets: [
          "Setup & Hardware/Localhost Check: 2 minutes prior to your allotted slot.",
          "Live Working Prototype Demo + Technical Walkthrough: 5 minutes.",
          "Jury Technical Q&A & Internship Scouting Assessment: 3 minutes.",
        ],
      },
      {
        heading: "Judging Evaluation Criteria",
        bullets: (edition?.metadata?.evaluationCriteria || []).map(
          (c) => `${c.param}: ${c.detail}`
        ),
      },
    ];
  } else {
    docTitle = `${eventTitle} — Official Guide Book`;
    docSubtitle = "End-to-End Rules, Rounds, Submissions, Team Code & Internship Guidelines";
    sections = [
      {
        heading: `About ${eventTitle}`,
        bullets: (edition?.metadata?.aboutText || edition?.description || "").split("\n").filter(Boolean),
      },
      {
        heading: "Team Rules & Categories",
        bullets: [
          `Team Size: ${edition?.teamSizeMin || 2} to ${edition?.teamSizeMax || 3} members per squad.`,
          isHackpick
            ? "Categories: Regular Team or Women's Only Team (eligible for special Top 3 Women's Cash Prize + Product Development Internship)."
            : "Categories: Business Pitch or Innovation Pitch (Women Students Only).",
          "Use your Team Code inside the Student Portal to invite/add teammates within team limits.",
        ],
      },
      {
        heading: "Round-Wise Roadmap",
        bullets: (edition?.rounds || []).map(
          (r) => `${r.title} (${r.shortDate || "TBA"}) — ${r.mode || "Hybrid"} — ${r.selection || ""}`
        ),
      },
      {
        heading: "Timeline & Support",
        bullets: [
          ...(edition?.metadata?.timeline || []).map((t) => `${t.activity}: ${t.schedule}`),
          `Helpdesk: ${edition?.metadata?.contactInfo?.email || "info@ugham.com"} | ${edition?.metadata?.contactInfo?.phone || "8667839838"}`,
        ],
      },
    ];
  }

  const accentColor = isHackpick ? "#2563EB" : "#7C3AED";
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${docTitle}</title>
  <style>
    body { font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif; margin: 0; padding: 32px 16px; background: #f8fafc; color: #0f172a; line-height: 1.6; }
    .sheet { max-width: 820px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 50px rgba(15,23,42,0.06); }
    .hero { background: linear-gradient(135deg, ${accentColor}, #7c3aed); color: #ffffff; padding: 32px; }
    .brand { font-size: 11px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; opacity: 0.9; margin-bottom: 8px; }
    h1 { margin: 0 0 8px 0; font-size: 26px; line-height: 1.25; }
    .sub { margin: 0; font-size: 14px; opacity: 0.92; }
    .content { padding: 28px 32px; display: grid; gap: 20px; }
    .card { border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px 20px; background: #f8fafc; }
    .card h2 { margin: 0 0 10px 0; font-size: 15px; color: ${accentColor}; font-weight: 800; }
    ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; font-size: 13.5px; color: #334155; }
    .footer { padding: 18px 32px; background: #f1f5f9; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; font-size: 12px; color: #64748b; }
    .print-btn { background: ${accentColor}; color: #fff; border: none; border-radius: 8px; padding: 8px 16px; font-weight: 700; cursor: pointer; font-size: 12px; }
    @media print { .print-btn { display: none; } body { background: #fff; padding: 0; } .sheet { box-shadow: none; border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="hero">
      <div class="brand">UGHAM OFFICIAL RESOURCE • ${eventTitle.toUpperCase()}</div>
      <h1>${docTitle}</h1>
      <p class="sub">${docSubtitle}</p>
    </div>
    <div class="content">
      ${sections
        .map(
          (s) => `
        <div class="card">
          <h2>${s.heading}</h2>
          <ul>
            ${s.bullets.map((b) => `<li>${b}</li>`).join("")}
          </ul>
        </div>`
        )
        .join("")}
    </div>
    <div class="footer">
      <span>UGHAM Innovation • Where Evolution Starts • info@ugham.com</span>
      <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
    </div>
  </div>
</body>
</html>`;

  const headers: Record<string, string> = {
    "Content-Type": "text/html; charset=utf-8",
  };
  if (download) {
    const safeFile = `${eventSlug}-${type}.html`.replace(/[^a-z0-9._-]/gi, "-");
    headers["Content-Disposition"] = `attachment; filename="${safeFile}"`;
  }

  return new NextResponse(html, { status: 200, headers });
}
