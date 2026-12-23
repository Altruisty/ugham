import { NextResponse } from "next/server";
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
import { setSessionCookie } from "@/lib/session";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";
import { isValidEmail } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function isEmailAlreadyRegistered(cleanEmail: string): Promise<boolean> {
  const existingHash = await getStudentPasswordHash(cleanEmail);
  if (existingHash) return true;

  try {
    const existingProfile = await getStudentProfile(cleanEmail);
    if (existingProfile) return true;
  } catch {}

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
    const ip = getClientIp(req);
    const rl = checkRateLimit({ key: `signup-check:${ip}`, limit: 30, windowMs: 60 * 1000 });
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

    const { searchParams } = new URL(req.url);
    const cleanEmail = (searchParams.get("email") || "").trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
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
    const ip = getClientIp(req);
    const body = await req.json();
    const { action, name, email, password, otp } = body;
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanName = String(name || "").trim();

    if (!isValidEmail(cleanEmail)) {
      return NextResponse.json({ success: false, error: "Please enter a valid email address." }, { status: 400 });
    }

    if (action === "send-otp") {
      const rl = checkRateLimit({
        key: `signup-otp:${ip}:${cleanEmail}`,
        limit: 5,
        windowMs: 15 * 60 * 1000,
      });
      if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

      if (!cleanName) {
        return NextResponse.json({ success: false, error: "Full name is required." }, { status: 400 });
      }
      if (!password || String(password).trim().length < 6) {
        return NextResponse.json({ success: false, error: "Password must be at least 6 characters." }, { status: 400 });
      }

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
      const rl = checkRateLimit({
        key: `signup-verify:${ip}:${cleanEmail}`,
        limit: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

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

      await sendCredentialsEmailViaResend({
        toEmail: cleanEmail,
        name: cleanName,
        password: cleanPass,
      });

      const res = NextResponse.json({
        success: true,
        user: {
          name: cleanName,
          email: cleanEmail,
          role: "participant",
        },
        message: "Account verified! Redirecting to your dashboard...",
      });
      setSessionCookie(res, { role: "participant", sub: cleanEmail, name: cleanName });
      return res;
    }

    return NextResponse.json({ success: false, error: "Invalid signup action." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || "Signup failed." }, { status: 500 });
  }
}
