import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getRegistrations } from "@/lib/db";
import {
  createPasswordOtp,
  getStudentPasswordHash,
  setStudentPassword,
  verifyPasswordOtp,
} from "@/lib/authStore";
import {
  sendCredentialsEmailViaResend,
  sendOtpEmailViaResend,
} from "@/lib/resendOtp";
import { getStudentProfile, saveStudentProfile } from "@/lib/studentProfile";

export const dynamic = "force-dynamic";

const PROFILES_FILE = path.join(process.cwd(), "data", "student_profiles.json");

async function isEmailAlreadyRegistered(cleanEmail: string): Promise<boolean> {
  // 1. Check password store (direct signup or previously changed password)
  const existingHash = await getStudentPasswordHash(cleanEmail);
  if (existingHash) return true;

  // 2. Check local student profiles
  try {
    if (fs.existsSync(PROFILES_FILE)) {
      const map = JSON.parse(fs.readFileSync(PROFILES_FILE, "utf-8") || "{}") || {};
      if (map[cleanEmail]) return true;
    }
  } catch {}

  // 3. Check registrations (leaders + squad members)
  try {
    const regs = await getRegistrations();
    const inRegs = regs.some(
      (r) =>
        (r.leader_email || "").trim().toLowerCase() === cleanEmail ||
        (Array.isArray(r.members) &&
          r.members.some((m) => (m.email || "").trim().toLowerCase() === cleanEmail))
    );
    if (inRegs) return true;
  } catch {}

  return false;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const cleanEmail = (searchParams.get("email") || "").trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ success: true, exists: false });
    }
    const exists = await isEmailAlreadyRegistered(cleanEmail);
    return NextResponse.json({ success: true, exists });
  } catch (err: any) {
    return NextResponse.json({ success: false, exists: false, error: err?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, name, email, password, otp } = body;
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanName = String(name || "").trim();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ success: false, error: "Please enter a valid email address." }, { status: 400 });
    }

    if (action === "send-otp") {
      if (!cleanName) {
        return NextResponse.json({ success: false, error: "Full name is required." }, { status: 400 });
      }
      if (!password || String(password).trim().length < 6) {
        return NextResponse.json({ success: false, error: "Password must be at least 6 characters." }, { status: 400 });
      }

      // Block duplicate emails server-side before issuing OTP
      const alreadyExists = await isEmailAlreadyRegistered(cleanEmail);
      if (alreadyExists) {
        return NextResponse.json(
          {
            success: false,
            alreadyRegistered: true,
            error: "This email is already registered. Please sign in instead.",
          },
          { status: 409 }
        );
      }

      const { otp: generatedOtp } = await createPasswordOtp(cleanEmail, 10);
      const sent = await sendOtpEmailViaResend({
        toEmail: cleanEmail,
        otp: generatedOtp,
        expiryMinutes: 10,
        purpose: "Signup Email OTP",
      });
      if (!sent.success) {
        return NextResponse.json(
          { success: false, error: sent.error || "Failed to send OTP via Resend API." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        provider: sent.provider,
        message: `Verification OTP sent to ${cleanEmail}. Valid for 10 minutes.`,
      });
    }

    if (action === "verify-and-create") {
      if (!cleanName || !password || String(password).trim().length < 6 || !otp) {
        return NextResponse.json(
          { success: false, error: "Name, password (min 6 chars), and 6-digit OTP are required." },
          { status: 400 }
        );
      }

      const check = await verifyPasswordOtp(cleanEmail, String(otp).trim(), true);
      if (!check.valid) {
        return NextResponse.json({ success: false, error: check.error || "Invalid or expired OTP." }, { status: 400 });
      }

      const cleanPass = String(password).trim();
      await setStudentPassword(cleanEmail, cleanPass);

      try {
        const existing = await getStudentProfile(cleanEmail);
        await saveStudentProfile({
          email: cleanEmail,
          name: existing?.name || cleanName,
          headline: existing?.headline || `${cleanName} • Student Innovator at UGHAM`,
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
      } catch {
        // best-effort profile creation
      }

      // Send Account Credentials email using the exact clean OTP template style via Resend API
      await sendCredentialsEmailViaResend({
        toEmail: cleanEmail,
        name: cleanName,
        password: cleanPass,
      });

      return NextResponse.json({
        success: true,
        user: {
          name: cleanName,
          email: cleanEmail,
          role: "participant",
        },
        message: "Account verified! Redirecting to your dashboard...",
      });
    }

    return NextResponse.json({ success: false, error: "Invalid signup action." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || "Signup failed." }, { status: 500 });
  }
}
