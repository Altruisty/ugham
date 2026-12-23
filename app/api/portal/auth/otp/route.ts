import { NextResponse } from "next/server";
import { getRegistrations } from "@/lib/db";
import {
  createPasswordOtp,
  getStudentPasswordHash,
  setStudentPassword,
  verifyPasswordOtp,
} from "@/lib/authStore";
import { getStudentProfile } from "@/lib/studentProfile";
import { sendOtpEmailViaResend } from "@/lib/resendOtp";
import { requireSession } from "@/lib/session";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";
import { isValidEmail } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const body = await req.json();
    const { action, email, otp, newPassword } = body;
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!isValidEmail(cleanEmail)) {
      return NextResponse.json({ success: false, error: "Valid registered email address is required." }, { status: 400 });
    }

    if (action === "send") {
      const rl = checkRateLimit({
        key: `otp-send:${ip}:${cleanEmail}`,
        limit: 5,
        windowMs: 15 * 60 * 1000,
      });
      if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

      const [existingHash, existingProfile, allRegs] = await Promise.all([
        getStudentPasswordHash(cleanEmail),
        getStudentProfile(cleanEmail),
        getRegistrations(),
      ]);
      const inRegs = allRegs.some(
        (r) =>
          (r.leader_email || "").toLowerCase() === cleanEmail ||
          (r.members || []).some((m) => (m.email || "").toLowerCase() === cleanEmail)
      );
      if (!existingHash && !existingProfile && !inRegs) {
        return NextResponse.json(
          { success: false, error: "No registered student account found for this email." },
          { status: 404 }
        );
      }

      const { otp: generatedOtp } = await createPasswordOtp(cleanEmail, 10);
      const sent = await sendOtpEmailViaResend({
        toEmail: cleanEmail,
        otp: generatedOtp,
        expiryMinutes: 10,
        purpose: "Password Reset OTP",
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
        message: `A 6-digit verification OTP has been sent to ${cleanEmail}. Valid for 10 minutes.`,
      });
    }

    if (action === "verify") {
      const rl = checkRateLimit({
        key: `otp-verify:${ip}:${cleanEmail}`,
        limit: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

      if (!otp) {
        return NextResponse.json({ success: false, error: "Please enter the 6-digit OTP." }, { status: 400 });
      }
      const res = await verifyPasswordOtp(cleanEmail, String(otp), false);
      if (!res.valid) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true, message: "OTP verified. You can now set a new password." });
    }

    if (action === "reset") {
      const rl = checkRateLimit({
        key: `otp-reset:${ip}:${cleanEmail}`,
        limit: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

      if (!otp || !newPassword || String(newPassword).trim().length < 6) {
        return NextResponse.json(
          { success: false, error: "Valid OTP and new password (at least 6 characters) are required." },
          { status: 400 }
        );
      }
      const check = await verifyPasswordOtp(cleanEmail, String(otp), true);
      if (!check.valid) {
        return NextResponse.json({ success: false, error: check.error }, { status: 400 });
      }
      await setStudentPassword(cleanEmail, String(newPassword).trim());
      return NextResponse.json({
        success: true,
        message: "Password updated successfully! You can now log in with your new password.",
      });
    }

    if (action === "change-direct") {
      // Strictly require authenticated session matching the target account (or admin)
      const auth = requireSession(req);
      if (auth.error) return auth.error;
      if (auth.session.role !== "admin" && auth.session.sub !== cleanEmail) {
        return NextResponse.json(
          { success: false, error: "Forbidden: you can only change your own password." },
          { status: 403 }
        );
      }
      if (!newPassword || String(newPassword).trim().length < 6) {
        return NextResponse.json(
          { success: false, error: "New password must be at least 6 characters." },
          { status: 400 }
        );
      }
      await setStudentPassword(cleanEmail, String(newPassword).trim());
      return NextResponse.json({
        success: true,
        message: "Your password has been updated securely!",
      });
    }

    return NextResponse.json({ success: false, error: "Invalid OTP action." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
