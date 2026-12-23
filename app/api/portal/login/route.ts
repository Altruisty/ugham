import { NextRequest, NextResponse } from "next/server";
import { getRegistrations } from "@/lib/db";
import { getStudentPasswordHash, verifyStudentPassword } from "@/lib/authStore";
import { getStudentProfile } from "@/lib/studentProfile";
import { safeCompare } from "@/lib/password";
import { setSessionCookie } from "@/lib/session";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const body = await req.json();
    const username = (body.username || "").trim();
    const password = (body.password || "").trim();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: "Please enter both username and password." },
        { status: 400 }
      );
    }

    const rl = checkRateLimit({
      key: `portal-login:${ip}:${username.toLowerCase()}`,
      limit: 12,
      windowMs: 15 * 60 * 1000,
    });
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

    // 1. Check Administrator Access via server-configured environment credentials
    const configuredAdminKeys = [
      process.env.ADMIN_PASSWORD,
      ...(process.env.ADMIN_ACCESS_KEYS ? process.env.ADMIN_ACCESS_KEYS.split(",") : []),
    ]
      .map((k) => (k || "").trim())
      .filter(Boolean);

    const adminUsernames = [
      "admin",
      (process.env.EMAIL_FROM_ADDRESS || "").trim().toLowerCase(),
      (process.env.EMAIL_REPLY_TO || "").trim().toLowerCase(),
    ].filter(Boolean);

    const passwordMatchesAdmin = configuredAdminKeys.some((k) => safeCompare(password, k));
    const userMatchesAdmin =
      adminUsernames.includes(username.toLowerCase()) ||
      configuredAdminKeys.some((k) => safeCompare(username, k));

    if (passwordMatchesAdmin && userMatchesAdmin) {
      const res = NextResponse.json({
        success: true,
        role: "admin",
        redirectUrl: "/myadmin",
        message: "Executive Desk Authentication Successful",
      });
      setSessionCookie(res, { role: "admin", sub: "admin", name: "UGHAM Admin" }, 60 * 60 * 12);
      return res;
    }

    // 2. Check Participant Access
    const email = username.toLowerCase();
    if (!email.includes("@")) {
      return NextResponse.json(
        { success: false, error: "Username must be your registered email address." },
        { status: 400 }
      );
    }

    const [existingHash, existingProfile] = await Promise.all([
      getStudentPasswordHash(email),
      getStudentProfile(email),
    ]);

    const passCheck = await verifyStudentPassword(email, password);
    if (!passCheck.valid) {
      return NextResponse.json(
        {
          success: false,
          error: existingHash
            ? "Invalid password. Your old default password no longer works after resetting. Use Forgot Password if needed."
            : "Invalid portal password. Use Forgot Password to reset via Email OTP.",
        },
        { status: 401 }
      );
    }

    const allRegistrations = await getRegistrations();
    const userRegistrations = allRegistrations.filter((reg: any) => {
      const isLeader = reg.leader_email?.toLowerCase() === email;
      const isMember =
        Array.isArray(reg.members) &&
        reg.members.some((m: any) => m.email?.toLowerCase() === email);
      return isLeader || isMember;
    });

    if (userRegistrations.length === 0) {
      if (existingHash || existingProfile) {
        const displayName = existingProfile?.name || email.split("@")[0];
        const res = NextResponse.json({
          success: true,
          role: "participant",
          needsPasswordChange: false,
          redirectUrl: "/portal",
          user: {
            email,
            name: displayName,
            college: existingProfile?.college || "",
            department: existingProfile?.department || "",
            yearOfStudy: existingProfile?.yearOfStudy || "",
            registrations: [],
          },
        });
        setSessionCookie(res, { role: "participant", sub: email, name: displayName });
        return res;
      }

      return NextResponse.json(
        {
          success: false,
          notRegistered: true,
          error: "Kindly register or sign up to access the portal.",
          message:
            "No account or squad registration was found for this email. Click Create Student Account (Sign Up) to enter right away, or register a squad.",
        },
        { status: 404 }
      );
    }

    const firstReg = userRegistrations[0];
    const memberObj = (firstReg.members || []).find((m: any) => m.email?.toLowerCase() === email);
    const studentName = existingProfile?.name || memberObj?.name || firstReg.leader_name || email.split("@")[0];
    const collegeName = existingProfile?.college || firstReg.college_name || "";
    const department = existingProfile?.department || firstReg.department || "";
    const yearOfStudy = existingProfile?.yearOfStudy || firstReg.year_of_study || "";

    const res = NextResponse.json({
      success: true,
      role: "participant",
      needsPasswordChange: existingHash ? false : passCheck.isDefault,
      redirectUrl: "/portal",
      user: {
        email,
        name: studentName,
        college: collegeName,
        department,
        yearOfStudy,
        registrations: userRegistrations,
      },
    });
    setSessionCookie(res, { role: "participant", sub: email, name: studentName, collegeName });
    return res;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to process login" },
      { status: 500 }
    );
  }
}
