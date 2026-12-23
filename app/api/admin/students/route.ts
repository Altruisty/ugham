import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getRegistrations } from "@/lib/db";
import {
  deleteStudentPassword,
  listAllPasswordEntries,
  setStudentPassword,
} from "@/lib/authStore";
import { getStudentProfile, saveStudentProfile } from "@/lib/studentProfile";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

const PROFILES_FILE = path.join(process.cwd(), "data", "student_profiles.json");
const IS_PROD = process.env.NODE_ENV === "production";

interface AdminStudentRow {
  email: string;
  username: string;
  name: string;
  source: string;
  passwordStatus: "Custom Password Set" | "Default (UGHAM2026)";
  passwordUpdatedAt?: string;
}

function readLocalProfiles(): Record<string, any> {
  if (IS_PROD) return {};
  try {
    if (!fs.existsSync(PROFILES_FILE)) return {};
    return JSON.parse(fs.readFileSync(PROFILES_FILE, "utf-8") || "{}") || {};
  } catch {
    return {};
  }
}

export async function GET(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const [regs, pwEntries] = await Promise.all([
      getRegistrations(),
      listAllPasswordEntries(),
    ]);
    const localProfiles = readLocalProfiles();

    const pwMap = new Map<string, string>();
    for (const p of pwEntries) pwMap.set(p.email.toLowerCase(), p.updatedAt);

    const studentsMap = new Map<string, AdminStudentRow>();

    // 1. All students from event registrations
    for (const r of regs) {
      const members =
        Array.isArray(r.members) && r.members.length > 0
          ? r.members
          : [{ name: r.leader_name, email: r.leader_email }];
      for (const m of members) {
        const email = (m.email || "").trim().toLowerCase();
        if (!email) continue;
        if (!studentsMap.has(email)) {
          studentsMap.set(email, {
            email,
            username: email,
            name: m.name || localProfiles[email]?.name || email.split("@")[0],
            source: r.team_name || "Event Registration",
            passwordStatus: pwMap.has(email) ? "Custom Password Set" : "Default (UGHAM2026)",
            passwordUpdatedAt: pwMap.get(email) || undefined,
          });
        }
      }
    }

    // 2. Standalone signup profiles
    for (const [k, prof] of Object.entries(localProfiles)) {
      const email = k.trim().toLowerCase();
      if (!email) continue;
      if (!studentsMap.has(email)) {
        studentsMap.set(email, {
          email,
          username: email,
          name: prof?.name || email.split("@")[0],
          source: "Direct Signup",
          passwordStatus: pwMap.has(email) ? "Custom Password Set" : "Default (UGHAM2026)",
          passwordUpdatedAt: pwMap.get(email) || undefined,
        });
      }
    }

    // 3. Any password-only entries
    for (const p of pwEntries) {
      const email = p.email.trim().toLowerCase();
      if (!studentsMap.has(email)) {
        studentsMap.set(email, {
          email,
          username: email,
          name: email.split("@")[0],
          source: "Account",
          passwordStatus: "Custom Password Set",
          passwordUpdatedAt: p.updatedAt,
        });
      }
    }

    const students = Array.from(studentsMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    return NextResponse.json({ success: true, students });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load students." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { email, name, newPassword } = await req.json();
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      return NextResponse.json({ success: false, error: "Valid student email required." }, { status: 400 });
    }

    if (newPassword && String(newPassword).trim().length > 0) {
      if (String(newPassword).trim().length < 6) {
        return NextResponse.json({ success: false, error: "Password must be at least 6 characters." }, { status: 400 });
      }
      await setStudentPassword(cleanEmail, String(newPassword).trim());
    }

    if (name && String(name).trim().length > 0) {
      const existing = await getStudentProfile(cleanEmail);
      await saveStudentProfile({
        email: cleanEmail,
        name: String(name).trim(),
        headline: existing?.headline || `${String(name).trim()} • Student Innovator at UGHAM`,
        location: existing?.location || "",
        college: existing?.college || "",
        department: existing?.department || "",
        yearOfStudy: existing?.yearOfStudy || "",
        preferredDomain: existing?.preferredDomain || "",
        bio: existing?.bio || "",
        avatarUrl: existing?.avatarUrl || "",
        skills: existing?.skills || [],
        githubUrl: existing?.githubUrl || "",
        linkedinUrl: existing?.linkedinUrl || "",
        portfolioUrl: existing?.portfolioUrl || "",
        otherUrl: existing?.otherUrl || "",
        resumeName: existing?.resumeName || "",
        resumeDataUrl: existing?.resumeDataUrl || "",
        projects: existing?.projects || [],
        highlights: existing?.highlights || [],
        certificates: existing?.certificates || [],
        workCalendar: existing?.workCalendar || [],
        updatedAt: new Date().toISOString(),
      });
    }

    return NextResponse.json({ success: true, message: `Updated student account ${cleanEmail}.` });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update student." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const email = (searchParams.get("email") || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ success: false, error: "Student email required." }, { status: 400 });
    }

    await deleteStudentPassword(email);

    if (!IS_PROD) {
      try {
        const profiles = readLocalProfiles();
        if (profiles[email]) {
          delete profiles[email];
          fs.writeFileSync(PROFILES_FILE, JSON.stringify(profiles, null, 2), "utf-8");
        }
      } catch {
        // ignore local cleanup error
      }
    }

    return NextResponse.json({
      success: true,
      message: `Removed credentials & profile for ${email}.`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to delete student." },
      { status: 500 }
    );
  }
}
