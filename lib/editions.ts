import fs from "fs";
import path from "path";
import { pgPool as pool, runOnceInitialized } from "./pgPool";

const DATA_DIR = path.join(process.cwd(), "data");
const EDITIONS_FILE = path.join(DATA_DIR, "event_editions.json");

export interface CustomFormFieldDef {
  id: string;
  label: string;
  type: "text" | "email" | "tel" | "url" | "select";
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export interface EventRoundTemplate {
  roundNumber: number;
  shortDate?: string;
  title: string;
  description: string;
  certificateNote: string;
  mode?: string;
  selection?: string;
  checklist?: string[];
}

export interface EventEditionMetadata {
  bannerImage?: string;
  quickHighlights?: string[];
  aboutText?: string;
  howItWorks?: Array<{ step: string; title: string; desc: string }>;
  eligibilityCriteria?: string;
  evaluationCriteria?: Array<{ param: string; detail: string }>;
  prizeSummary?: string;
  prizesList?: Array<{ label: string; amount: string; note: string }>;
  whyEvent?: Array<{ title: string; desc: string }>;
  timeline?: Array<{ activity: string; schedule: string }>;
  calendarDate?: string;
  venue?: string;
  registrationWindow?: string;
  partnersList?: Array<{ role: string; name: string; logoUrl?: string }>;
  organizedBy?: { name: string; description: string; logoUrl?: string };
  pastHighlightsNote?: string;
  pastImages?: string[];
  contactInfo?: { phone: string; email: string; collaborationNote: string };
  regNotificationText?: string;
  regMailNote?: string;
  requireDomain?: boolean;
  enableWomensCategory?: boolean;
  guideBookUrl?: string;
  brochureUrl?: string;
  round1SamplePptUrl?: string;
  round2SampleVideoUrl?: string;
  round2SamplePptUrl?: string;
  round2VideoRequirements?: string[];
  finaleGuideUrl?: string;
  finaleSamplePptUrl?: string;
  certificateTemplates?: {
    participation?: string;
    appreciation?: string;
    excellence?: string;
    winner?: string;
    womensAward?: string;
    internship?: string;
  };
  problemStatementsByDomain?: Record<string, string[]>;
  customFields?: CustomFormFieldDef[];
}

export interface EventEditionRecord {
  slug: string; // e.g., "shepitch_chennai", "shepitch_chennai_e3", "hackpick", "hackpick_e2"
  series: "shepitch_chennai" | "shepitch_coimbatore" | "hackpick";
  editionNumber: number;
  title: string;
  badgeText: string;
  tagline: string;
  description: string;
  status: "draft" | "active" | "upcoming" | "past";
  registrationClosed?: boolean;
  pricingMode: "per_member" | "flat_team";
  feeAmount: number;
  teamSizeMin: number;
  teamSizeMax: number;
  tracks?: string[];
  domains: string[];
  whatsappLink: string;
  scheduleNote: string;
  rounds: EventRoundTemplate[];
  metadata?: EventEditionMetadata;
  createdAt: string;
}

export const DEFAULT_EDITIONS: EventEditionRecord[] = [
  {
    slug: "hackpick",
    series: "hackpick",
    editionNumber: 1,
    title: "HackPick Chennai Edition",
    badgeText: "NATIONAL LEVEL INDUSTRY PROBLEM SOLVING HACKATHON",
    tagline: "IDEATE. DESIGN. BUILD. GET HIRED.",
    description:
      "Turn industry challenges into innovative solutions. Transform your ideas into working prototypes. Get recognized and unlock career opportunities. HACKPICK Chennai Edition challenges students and aspiring innovators to identify real-world problems and build functional working prototypes.",
    status: "active",
    pricingMode: "flat_team",
    feeAmount: 299,
    teamSizeMin: 2,
    teamSizeMax: 3,
    tracks: ["AI & ML", "Cloud Computing", "FinTech", "SAAS", "Cybersecurity", "Open Innovation"],
    domains: ["AI & ML", "Cloud Computing", "FinTech", "SAAS", "Cybersecurity", "Open Innovation"],
    whatsappLink: "https://chat.whatsapp.com/invite/ugham-hackpick-2026",
    scheduleNote: "Dec 8, 2026 – Jan 15, 2027 • Grand Finale Feb 27, 2027",
    rounds: [
      {
        roundNumber: 1,
        shortDate: "Jan 22",
        title: "ROUND 1 – Problem Statement Selection & Online Solution Submission",
        description:
          "Participants must select one problem statement from the industry-related challenges provided by the organisers. Teams must analyse their selected problem and develop an innovative solution that addresses the identified challenge.",
        certificateNote: "Official PPT Template • Online PPT submission",
        mode: "Online PPT submission",
        selection: "Shortlisted teams move to Round 2 Prototype Design",
        checklist: [
          "Explore the available industry problem statements.",
          "Select one problem statement.",
          "Analyse the problem and identify its challenges.",
          "Develop an innovative and practical solution.",
          "Prepare your solution using the official PPT template provided by the organisers.",
          "Submit the completed presentation online.",
        ],
      },
      {
        roundNumber: 2,
        shortDate: "Feb 01",
        title: "ROUND 2 – Prototype Design & Video Presentation",
        description:
          "The best teams will move to the prototype design stage, where they must transform their proposed solutions into detailed prototype designs.",
        certificateNote: "Top 250 teams advance to the Offline Grand Finale",
        mode: "Online Submission",
        selection: "Top 250 teams advance to the Offline Grand Finale",
        checklist: [
          "Detailed prototype design.",
          "Explanation of the prototype structure and functionality.",
          "Video presentation explaining the problem, proposed solution, design, and implementation approach.",
          "Online submission of both the prototype design and video presentation (Drive link open to view).",
        ],
      },
      {
        roundNumber: 3,
        shortDate: "Feb 27",
        title: "ROUND 3 – Working Prototype Development & Offline Grand Finale",
        description:
          "The Top 250 finalist teams will build and demonstrate their functional working prototypes at the offline Grand Finale.",
        certificateNote: "₹1,00,000 Prize Pool + Stipend, Product & Guaranteed Project Internships",
        mode: "Offline – Physical prototype demonstration and presentation",
        selection: "Top 3 Winners, Top 3 Women's Only Teams, Top 15 Best Teams & Top 230 Team of Excellence",
        checklist: [
          "Develop a working prototype based on your submitted design.",
          "Demonstrate the functionality of your prototype.",
          "Explain the problem statement and proposed solution.",
          "Present the technical implementation and real-world applications.",
          "Participate in the final jury evaluation and Q&A session.",
        ],
      },
    ],
    metadata: {
      bannerImage: "/assets/img/hackpick-logo-dummy.svg",
      enableWomensCategory: true,
      guideBookUrl: "/api/resources/doc?type=guidebook&event=hackpick",
      brochureUrl: "/api/resources/doc?type=brochure&event=hackpick",
      round1SamplePptUrl: "/api/resources/doc?type=round1-ppt&event=hackpick",
      round2SamplePptUrl: "/api/resources/doc?type=round2-ppt&event=hackpick",
      round2SampleVideoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      round2VideoRequirements: [
        "1. Team Introduction & Selected Industry Problem Statement (0:00 – 0:45)",
        "2. System Architecture, Tech Stack & Design Walkthrough (0:45 – 2:00)",
        "3. Live / Simulated Prototype Demonstration & Key Workflows (2:00 – 3:30)",
        "4. Real-World Scalability, Security & Impact Summary (3:30 – 4:30)",
        "5. Upload MP4/Video to Google Drive with 'Anyone with the link can view' enabled",
      ],
      finaleGuideUrl: "/api/resources/doc?type=finale-guide&event=hackpick",
      finaleSamplePptUrl: "/api/resources/doc?type=finale-ppt&event=hackpick",
      problemStatementsByDomain: {
        "AI & ML": [
          "HP-AI-01: Real-Time Vernacular Customer Support & Ticket Auto-Triage Copilot",
          "HP-AI-02: Predictive Equipment Maintenance using Edge Anomaly Detection",
          "HP-AI-03: Automated Resume Verification & Skill Gap Matching Engine",
        ],
        "Cloud Computing": [
          "HP-CLD-01: Multi-Cloud Cost Optimizer & Idle Container Auto-Scaler",
          "HP-CLD-02: Zero-Downtime Blue/Green Microservice Deployment Dashboard",
          "HP-CLD-03: Serverless Edge Function Cold-Start Reducer for SMEs",
        ],
        "FinTech": [
          "HP-FIN-01: Real-Time UPI Phishing & Mule-Account Anomaly Blocker",
          "HP-FIN-02: MSME Invoice Financing & GST Cash-Flow Predictor",
          "HP-FIN-03: Gamified Micro-Savings & Financial Literacy Engine for Gen-Z",
        ],
        "SAAS": [
          "HP-SAAS-01: No-Code Workflow Automation Builder for College & Campus Placement Cells",
          "HP-SAAS-02: Unified Client Onboarding & Milestone Billing Portal for Agencies",
          "HP-SAAS-03: Collaborative QA Bug-Reproduction Recorder with DOM Snapshots",
        ],
        "Cybersecurity": [
          "HP-SEC-01: Real-Time Deepfake Voice & Scam Call Detector for Consumer Devices",
          "HP-SEC-02: Automated API Endpoint Secrets & Vulnerability Scanner in CI/CD",
          "HP-SEC-03: Campus Wi-Fi Zero-Trust Device Fingerprinting & Threat Monitor",
        ],
        "Open Innovation": [
          "HP-OPEN-01: Smart Assistive Navigation & Braille Reader for Visually Impaired Learners",
          "HP-OPEN-02: Hyper-Local Farm-to-Market Cold Chain IoT Tracker",
          "HP-OPEN-03: Smart Solid-Waste Segregation & Municipal Route Optimizer",
        ],
      },
      quickHighlights: [
        "National-Level Hackathon",
        "3 Rounds of Innovation",
        "299Rs Reg Fee for per Team",
        "25+ Industry Partner for Intern & problem statement",
        "6 Domain of problem statement",
        "Cash Prizes Worth ₹1,00,000",
        "Stipend-Based Internship Opportunities for Winner Teams",
        "Guarantee Project Internship for all 230 finalists",
      ],
      aboutText:
        "HACKPICK is an innovation-driven event designed to bridge the gap between academic knowledge and real-world industry challenges.\nThe event provides students with an opportunity to work on practical problem statements, think critically, develop creative solutions, and demonstrate their technical abilities.\nUnlike conventional competitions that focus only on presenting ideas, HACKPICK follows a structured approach that takes participants through problem identification, solution development, prototype designing, and working model implementation.\nOur objective is to encourage students to move beyond theoretical knowledge and develop solutions that have practical applications and industry relevance.",
      howItWorks: [
        { step: "01", title: "Register Your Team", desc: "Register for HACKPICK and get ready to participate in the national-level competition." },
        { step: "02", title: "Choose Your Problem Statement", desc: "Explore the industry problem statements and select one challenge your team wants to solve." },
        { step: "03", title: "Submit Your Solution", desc: "Develop your proposed solution and submit it using the official PPT template." },
        { step: "04", title: "Design Your Prototype", desc: "Shortlisted teams prepare a prototype design and video presentation." },
        { step: "05", title: "Build Your Working Prototype", desc: "Finalist teams develop functional prototypes and prepare for the offline Grand Finale." },
        { step: "06", title: "Present, Compete & Win", desc: "Demonstrate your innovation before the jury and compete for prizes and internship opportunities." },
      ],
      eligibilityCriteria: "Open to students and aspiring innovators across India (Regular Team or Women's Only Team • 2–3 members).",
      evaluationCriteria: [
        { param: "Innovation", detail: "Originality and creativity of the idea" },
        { param: "Problem Understanding", detail: "Understanding of the selected challenge" },
        { param: "Technical Feasibility", detail: "Possibility of implementing the solution" },
        { param: "Practical Application", detail: "Real-world usefulness" },
        { param: "Prototype Quality", detail: "Design, functionality and execution" },
        { param: "Presentation", detail: "Clarity and communication" },
      ],
      prizeSummary: "₹1,00,000 Total Cash Prize Pool",
      prizesList: [
        { label: "01 • 1st Prize", amount: "₹20,000", note: "Cash Prize + Stipend-based Internship for winning 3 teams + Participation certificates" },
        { label: "02 • 2nd Prize", amount: "₹15,000", note: "Cash Prize + Stipend-based Internship for winning 3 teams + Participation certificates" },
        { label: "03 • 3rd Prize", amount: "₹10,000", note: "Cash Prize + Stipend-based Internship for winning 3 teams + Participation certificates" },
        { label: "Women's Only • Top 3 Teams", amount: "₹5,000", note: "Cash Prize ₹5,000 + Product Development Internship for all 3 teams + Participation certificates" },
        { label: "Top 15 Best Teams", amount: "₹3,000", note: "Cash Prize ₹3,000 + Product Development Internship for all 15 teams + Participation certificates" },
        { label: "Top 230 Team of Excellence", amount: "Internship", note: "Project Internship for all 230 teams + Participation certificates" },
      ],
      whyEvent: [
        { title: "Innovation & Creativity", desc: "Explore challenges and develop original solutions using your creativity and technical knowledge." },
        { title: "Hands-on Experience", desc: "Move beyond theoretical knowledge and gain practical experience through prototype development." },
        { title: "Industry Exposure", desc: "Showcase your work before an evaluation panel and gain exposure to industry-oriented challenges." },
        { title: "Recognition & Rewards", desc: "Compete for cash prizes and recognition for your innovative solutions." },
        { title: "Career Opportunities", desc: "Get considered for internship opportunities, including stipend-based opportunities for winning teams." },
      ],
      timeline: [
        { activity: "Registration Opens", schedule: "Dec 8, 2026" },
        { activity: "Registration Closes", schedule: "Jan 15, 2027" },
        { activity: "Round 1 Start", schedule: "Jan 22, 2027" },
        { activity: "Round 1 End", schedule: "Jan 25, 2027" },
        { activity: "Round 1 Results", schedule: "Jan 30, 2027" },
        { activity: "Round 2 Start", schedule: "Feb 01, 2027" },
        { activity: "Round 2 End", schedule: "Feb 10, 2027" },
        { activity: "Round 2 Results", schedule: "Feb 12, 2027" },
        { activity: "Grand Finale", schedule: "Feb 27, 2027" },
      ],
      calendarDate: "Feb 27, 2027",
      registrationWindow: "Dec 8, 2026 – Jan 15, 2027",
      partnersList: [
        { role: "COLLEGE PARTNER", name: "Academic Partners", logoUrl: "/assets/img/partner-campusx.png" },
        { role: "INTERNSHIP PARTNERS", name: "Industry Internship Partners", logoUrl: "/assets/img/partner-seclance.png" },
        { role: "ECOSYSTEM PARTNER", name: "Ecosystem Partner", logoUrl: "/assets/img/partner-shortfundly.png" },
        { role: "POWERED BY", name: "Altruisty Innovation", logoUrl: "/assets/img/partner-altruisty.png" },
      ],
      organizedBy: {
        name: "Altruisty Innovation Private Limited",
        description:
          "HACKPICK is organised with the objective of encouraging student innovation, promoting industry-oriented problem-solving, and creating opportunities for emerging talent.",
        logoUrl: "/assets/img/partner-altruisty.png",
      },
      pastHighlightsNote: "Innovation. Collaboration. Achievement.",
      pastImages: ["/assets/img/event-1.jpg", "/assets/img/event-2.jpg", "/assets/img/final_photo_1.jpg"],
      contactInfo: {
        phone: "8667839838",
        email: "info@ugham.com",
        collaborationNote: "We are open for collaborations with colleges, companies, industry experts, and internship partners.",
      },
    },
    createdAt: "2026-10-01T00:00:00.000Z",
  },
  {
    slug: "shepitch_chennai",
    series: "shepitch_chennai",
    editionNumber: 2,
    title: "SHEPITCH CHENNAI EDITION - 2",
    badgeText: "NATIONAL LEVEL WOMEN'S PITCHING COMPETITION",
    tagline: "SHE DREAMS. SHE CREATES. SHE LEADS.",
    description:
      "ShePitch is a national-level women's pitching competition designed to encourage women students and aspiring innovators to transform their ideas, develop innovative solutions, explore entrepreneurship, and showcase their talents before industry experts, mentors, and investors.",
    status: "draft",
    pricingMode: "per_member",
    feeAmount: 99,
    teamSizeMin: 3,
    teamSizeMax: 4,
    tracks: ["Business Pitch", "Innovation Pitch"],
    domains: ["AI", "SAAS", "EDUTECH", "HEALTHCARE", "FINTECH", "AGRITECH", "IOT", "MECHANICAL", "CYBER SECURITY", "OPEN INNOVATION"],
    whatsappLink: "https://chat.whatsapp.com/invite/ugham-shepitch-chennai",
    scheduleNote: "Chennai Hub • ₹99 Per Student",
    rounds: [
      {
        roundNumber: 1,
        title: "ROUND 1 – IDEA / BUSINESS CONCEPT SUBMISSION",
        description: "The first round focuses on identifying promising business ideas and innovative solutions using the official PPT template.",
        certificateNote: "Online Submission • Official PPT Template",
        mode: "Online Submission",
        selection: "Shortlisted teams advance to Round 2 Concept Development",
      },
      {
        roundNumber: 2,
        title: "ROUND 2 – CONCEPT DEVELOPMENT & VIDEO PRESENTATION",
        description: "Shortlisted teams demonstrate development, revenue strategy, prototype design, and customer feasibility through video presentation & PPT.",
        certificateNote: "Top 100 teams in each category selected for Offline Grand Finale",
        mode: "Online Evaluation",
        selection: "Top 100 teams in each category advance to Offline Grand Finale",
      },
      {
        roundNumber: 3,
        title: "ROUND 3 – FINAL PITCH & OFFLINE GRAND FINALE",
        description: "The 100 teams in each category present their business models or working prototypes before the final jury evaluation panel and investors.",
        certificateNote: "₹60,000 Total Prize Pool + Top 15 Product Development Internships",
        mode: "Offline – Physical presentation and demonstration",
        selection: "Top 3 Winners in each track & Top 15 Best Teams",
      },
    ],
    metadata: {
      bannerImage: "/assets/img/shepitch-logo-dummy.svg",
      quickHighlights: [
        "National-Level Women's Competition",
        "Open to Women Students",
        "2 Pitch Categories",
        "3 Rounds of Competition",
        "500+ Expected Women Participants",
        "20+ Industry Experts",
        "₹60,000 Total Prize Pool",
      ],
      aboutText:
        "ShePitch is an initiative by UGHAM designed to empower women students by providing a platform to demonstrate their entrepreneurial thinking, creativity, technical knowledge, and innovation capabilities.\nThe competition focuses on two important areas:\nBusiness Pitch: Encouraging women to transform business ideas into viable business models and entrepreneurial ventures.\nInnovation Pitch: Encouraging women to develop creative ideas, innovative projects, and practical technology-driven solutions.",
      eligibilityCriteria: "Eligibility: Women Students Only.",
      prizeSummary: "₹60,000 Total Cash Prize Pool",
      calendarDate: "To be announced",
      registrationWindow: "To be announced",
      organizedBy: {
        name: "UGHAM Innovation OPC Private Limited",
        description:
          "UGHAM is an innovation-focused organisation working to empower students through innovation development, skill development, industry connections, and career opportunities.",
        logoUrl: "/assets/img/u-logo.png",
      },
      pastHighlightsNote: "Innovation. Empowerment. Achievement.",
      pastImages: ["/assets/img/event-1.jpg", "/assets/img/event-2.jpg", "/assets/img/final_photo_1.jpg"],
      contactInfo: {
        phone: "8667839838",
        email: "info@ugham.com",
        collaborationNote:
          "We welcome collaborations with colleges, companies, industry experts, mentors, investors, and internship partners who wish to support women innovators and entrepreneurs.",
      },
    },
    createdAt: "2026-10-01T00:00:00.000Z",
  },
  {
    slug: "shepitch_coimbatore",
    series: "shepitch_coimbatore",
    editionNumber: 1,
    title: "ShePitch Coimbatore Edition",
    badgeText: "COIMBATORE EDITION 1",
    tagline: "SHE DREAMS. SHE CREATES. SHE LEADS.",
    description:
      "Regional women-led startup & prototype challenge serving Coimbatore and Western Tamil Nadu innovation chapters across Business Pitch and Innovation Pitch tracks.",
    status: "draft",
    pricingMode: "per_member",
    feeAmount: 99,
    teamSizeMin: 3,
    teamSizeMax: 4,
    tracks: ["Business Pitch", "Innovation Pitch"],
    domains: ["AI", "SAAS", "EDUTECH", "HEALTHCARE", "FINTECH", "AGRITECH", "IOT", "MECHANICAL", "CYBER SECURITY", "OPEN INNOVATION"],
    whatsappLink: "https://chat.whatsapp.com/invite/ugham-shepitch-coimbatore",
    scheduleNote: "Coimbatore Chapter • ₹99 Per Student",
    rounds: [
      {
        roundNumber: 1,
        title: "ROUND 1 – IDEA / BUSINESS CONCEPT SUBMISSION",
        description: "Submit your Business Pitch or Innovation Pitch concept deck using the official PPT template.",
        certificateNote: "Online Submission • Official PPT Template",
        mode: "Online Submission",
      },
      {
        roundNumber: 2,
        title: "ROUND 2 – CONCEPT DEVELOPMENT & VIDEO PRESENTATION",
        description: "Submit prototype design, concept feasibility, and video walkthrough online.",
        certificateNote: "Finalists advance to Offline Grand Finale",
        mode: "Online Evaluation",
      },
      {
        roundNumber: 3,
        title: "ROUND 3 – FINAL PITCH & OFFLINE GRAND FINALE",
        description: "On-stage finals in Coimbatore before venture partners, mentors, and technical jury.",
        certificateNote: "Grants, Incubation & Product Development Internships",
        mode: "Offline – Physical Grand Finale",
      },
    ],
    metadata: {
      bannerImage: "/assets/img/shepitch-logo-dummy.svg",
      quickHighlights: [
        "Regional Women's Innovation Chapter",
        "Open to Women Students",
        "2 Pitch Categories",
        "3 Rounds of Competition",
        "₹60,000 Total Prize Pool",
      ],
      eligibilityCriteria: "Eligibility: Women Students Only.",
      prizeSummary: "₹60,000 Total Cash Prize Pool",
      organizedBy: {
        name: "UGHAM Innovation OPC Private Limited",
        description:
          "UGHAM is an innovation-focused organisation working to empower students through innovation development, skill development, industry connections, and career opportunities.",
        logoUrl: "/assets/img/u-logo.png",
      },
      contactInfo: {
        phone: "8667839838",
        email: "info@ugham.com",
        collaborationNote:
          "We welcome collaborations with colleges, companies, industry experts, mentors, investors, and internship partners who wish to support women innovators and entrepreneurs.",
      },
    },
    createdAt: "2026-10-05T00:00:00.000Z",
  },
];

function ensureLocalEditionsFile(): EventEditionRecord[] {
  if (process.env.NODE_ENV === "production") return DEFAULT_EDITIONS;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(EDITIONS_FILE)) {
    fs.writeFileSync(EDITIONS_FILE, JSON.stringify(DEFAULT_EDITIONS, null, 2), "utf-8");
    return DEFAULT_EDITIONS;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(EDITIONS_FILE, "utf-8"));
    return Array.isArray(raw) && raw.length > 0 ? raw : DEFAULT_EDITIONS;
  } catch {
    return DEFAULT_EDITIONS;
  }
}

async function initEditionsDb() {
  if (!pool) return;
  return runOnceInitialized("event_editions_init", async () => {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS event_editions (
          slug VARCHAR(80) PRIMARY KEY,
          series VARCHAR(50) NOT NULL,
          edition_number INT NOT NULL,
          title VARCHAR(200) NOT NULL,
          badge_text VARCHAR(120) NOT NULL,
          tagline VARCHAR(255),
          description TEXT,
          status VARCHAR(30) NOT NULL DEFAULT 'active',
          pricing_mode VARCHAR(30) NOT NULL DEFAULT 'per_member',
          fee_amount INT NOT NULL DEFAULT 99,
          team_size_min INT NOT NULL DEFAULT 3,
          team_size_max INT NOT NULL DEFAULT 4,
          tracks JSONB DEFAULT '[]',
          domains JSONB DEFAULT '[]',
          whatsapp_link TEXT,
          schedule_note VARCHAR(255),
          rounds JSONB DEFAULT '[]',
          metadata JSONB DEFAULT '{}',
          registration_closed BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
      await client.query(`
        ALTER TABLE event_editions ADD COLUMN IF NOT EXISTS registration_closed BOOLEAN DEFAULT FALSE;
        ALTER TABLE event_editions ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';
        CREATE TABLE IF NOT EXISTS app_meta (
          key VARCHAR(64) PRIMARY KEY,
          value TEXT
        );
      `);
      const v4SeedDone = await client.query(`SELECT value FROM app_meta WHERE key = 'hub_v4_hackpick_shepitch_draft'`);
      if (v4SeedDone.rows.length === 0) {
        const hpDef = DEFAULT_EDITIONS.find((e) => e.slug === "hackpick");
        if (hpDef) {
          await client.query(
            `UPDATE event_editions
             SET title = $1,
                 badge_text = $2,
                 tagline = $3,
                 description = $4,
                 fee_amount = $5,
                 domains = $6,
                 schedule_note = $7,
                 rounds = $8,
                 metadata = $9,
                 status = 'active'
             WHERE slug = 'hackpick'`,
            [
              hpDef.title,
              hpDef.badgeText,
              hpDef.tagline,
              hpDef.description,
              hpDef.feeAmount,
              JSON.stringify(hpDef.domains || []),
              hpDef.scheduleNote,
              JSON.stringify(hpDef.rounds || []),
              JSON.stringify(hpDef.metadata || {}),
            ]
          );
        }
        await client.query(
          `UPDATE event_editions
           SET status = 'draft'
           WHERE slug IN ('shepitch_chennai', 'shepitch_coimbatore')`
        );
        await client.query(
          `INSERT INTO app_meta (key, value) VALUES ('hub_v4_hackpick_shepitch_draft', 'true') ON CONFLICT (key) DO NOTHING`
        );
      }
      const v5SeedDone = await client.query(`SELECT value FROM app_meta WHERE key = 'hub_v5_hackpick_1lakh_resources'`);
      if (v5SeedDone.rows.length === 0) {
        const hpDef = DEFAULT_EDITIONS.find((e) => e.slug === "hackpick");
        if (hpDef) {
          await client.query(
            `UPDATE event_editions
             SET rounds = $1,
                 metadata = $2,
                 schedule_note = $3
             WHERE slug = 'hackpick'`,
            [
              JSON.stringify(hpDef.rounds || []),
              JSON.stringify(hpDef.metadata || {}),
              hpDef.scheduleNote,
            ]
          );
        }
        await client.query(
          `INSERT INTO app_meta (key, value) VALUES ('hub_v5_hackpick_1lakh_resources', 'true') ON CONFLICT (key) DO NOTHING`
        );
      }
      const countRes = await client.query(`SELECT COUNT(*)::int AS cnt FROM event_editions`);
      if (countRes.rows[0]?.cnt === 0) {
        const localSeed = ensureLocalEditionsFile();
        for (const ed of localSeed) {
          await client.query(
            `INSERT INTO event_editions (
              slug, series, edition_number, title, badge_text, tagline, description, status,
              pricing_mode, fee_amount, team_size_min, team_size_max, tracks, domains, whatsapp_link,
              schedule_note, rounds, created_at
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
            ON CONFLICT (slug) DO NOTHING`,
            [
              ed.slug,
              ed.series,
              ed.editionNumber,
              ed.title,
              ed.badgeText,
              ed.tagline,
              ed.description,
              ed.status,
              ed.pricingMode,
              ed.feeAmount,
              ed.teamSizeMin,
              ed.teamSizeMax,
              JSON.stringify(ed.tracks || []),
              JSON.stringify(ed.domains || []),
              ed.whatsappLink,
              ed.scheduleNote,
              JSON.stringify(ed.rounds || []),
              ed.createdAt,
            ]
          );
        }
      }
    } finally {
      client.release();
    }
  }).catch((err) => {
    console.warn("Postgres initEditionsDb warning:", err?.message || err);
    throw err;
  });
}

export async function getEventEditions(): Promise<EventEditionRecord[]> {
  if (pool) {
    try {
      await initEditionsDb();
      const res = await pool.query(`SELECT * FROM event_editions ORDER BY created_at DESC, edition_number DESC`);
      if (res.rows.length > 0) {
        return res.rows.map((r) => ({
          slug: r.slug,
          series: r.series,
          editionNumber: r.edition_number,
          title: r.title,
          badgeText: r.badge_text,
          tagline: r.tagline || "",
          description: r.description || "",
          status: r.status,
          registrationClosed: Boolean(r.registration_closed),
          pricingMode: r.pricing_mode,
          feeAmount: r.fee_amount,
          teamSizeMin: r.team_size_min,
          teamSizeMax: r.team_size_max,
          tracks: typeof r.tracks === "string" ? JSON.parse(r.tracks) : r.tracks || [],
          domains: typeof r.domains === "string" ? JSON.parse(r.domains) : r.domains || [],
          whatsappLink: r.whatsapp_link || "",
          scheduleNote: r.schedule_note || "",
          rounds: typeof r.rounds === "string" ? JSON.parse(r.rounds) : r.rounds || [],
          metadata: typeof r.metadata === "string" ? JSON.parse(r.metadata) : r.metadata || {},
          createdAt: new Date(r.created_at).toISOString(),
        }));
      }
    } catch (err) {
      console.error("Postgres getEventEditions error:", err);
    }
  }
  return ensureLocalEditionsFile();
}

export async function upsertEventEdition(ed: EventEditionRecord): Promise<EventEditionRecord[]> {
  if (pool) {
    try {
      await initEditionsDb();
      await pool.query(
        `INSERT INTO event_editions (
          slug, series, edition_number, title, badge_text, tagline, description, status,
          pricing_mode, fee_amount, team_size_min, team_size_max, tracks, domains, whatsapp_link,
          schedule_note, rounds, metadata, registration_closed, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
        ON CONFLICT (slug) DO UPDATE SET
          title = EXCLUDED.title,
          badge_text = EXCLUDED.badge_text,
          tagline = EXCLUDED.tagline,
          description = EXCLUDED.description,
          status = EXCLUDED.status,
          pricing_mode = EXCLUDED.pricing_mode,
          fee_amount = EXCLUDED.fee_amount,
          team_size_min = EXCLUDED.team_size_min,
          team_size_max = EXCLUDED.team_size_max,
          tracks = EXCLUDED.tracks,
          domains = EXCLUDED.domains,
          whatsapp_link = EXCLUDED.whatsapp_link,
          schedule_note = EXCLUDED.schedule_note,
          rounds = EXCLUDED.rounds,
          metadata = EXCLUDED.metadata,
          registration_closed = EXCLUDED.registration_closed`,
        [
          ed.slug,
          ed.series,
          ed.editionNumber,
          ed.title,
          ed.badgeText,
          ed.tagline,
          ed.description,
          ed.status,
          ed.pricingMode,
          ed.feeAmount,
          ed.teamSizeMin,
          ed.teamSizeMax,
          JSON.stringify(ed.tracks || []),
          JSON.stringify(ed.domains || []),
          ed.whatsappLink,
          ed.scheduleNote,
          JSON.stringify(ed.rounds || []),
          JSON.stringify(ed.metadata || {}),
          Boolean(ed.registrationClosed),
          ed.createdAt || new Date().toISOString(),
        ]
      );
    } catch (err) {
      console.error("Postgres upsertEventEdition error:", err);
    }
  }

  if (process.env.NODE_ENV !== "production") {
    const list = ensureLocalEditionsFile();
    const idx = list.findIndex((item) => item.slug === ed.slug);
    if (idx >= 0) {
      list[idx] = ed;
    } else {
      list.unshift(ed);
    }
    try {
      fs.writeFileSync(EDITIONS_FILE, JSON.stringify(list, null, 2), "utf-8");
    } catch {}
  }
  return getEventEditions();
}

export async function updateEditionStatus(
  slug: string,
  status?: "draft" | "active" | "upcoming" | "past",
  registrationClosed?: boolean
): Promise<EventEditionRecord[]> {
  if (pool) {
    try {
      await initEditionsDb();
      if (status !== undefined) {
        await pool.query(`UPDATE event_editions SET status = $1 WHERE slug = $2`, [status, slug]);
      }
      if (typeof registrationClosed === "boolean") {
        await pool.query(`UPDATE event_editions SET registration_closed = $1 WHERE slug = $2`, [registrationClosed, slug]);
      }
    } catch (err) {
      console.error("Postgres updateEditionStatus error:", err);
      if (process.env.NODE_ENV === "production") throw err;
    }
  }

  if (process.env.NODE_ENV !== "production") {
    const list = ensureLocalEditionsFile();
    const item = list.find((ed) => ed.slug === slug);
    if (item) {
      if (status !== undefined) item.status = status;
      if (typeof registrationClosed === "boolean") item.registrationClosed = registrationClosed;
      try {
        fs.writeFileSync(EDITIONS_FILE, JSON.stringify(list, null, 2), "utf-8");
      } catch {}
    }
  }
  return getEventEditions();
}
