import { NextRequest, NextResponse } from "next/server";
import { getRegistrations } from "@/lib/db";
import { getStudentPasswordHash, verifyStudentPassword } from "@/lib/authStore";
import { getStudentProfile } from "@/lib/studentProfile";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = (body.username || "").trim();
    const password = (body.password || "").trim();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: "Please enter both username and password." },
        { status: 400 }
      );
    }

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

    if (
      configuredAdminKeys.includes(password) &&
      (adminUsernames.includes(username.toLowerCase()) || configuredAdminKeys.includes(username))
    ) {
      return NextResponse.json({
        success: true,
        role: "admin",
        redirectUrl: "/myadmin",
        message: "Executive Desk Authentication Successful",
      });
    }

    // 2. Check Participant Access
    const email = username.toLowerCase();
    if (!email.includes("@")) {
      return NextResponse.json(
        { success: false, error: "Username must be your registered email address." },
        { status: 400 }
      );
    }

    // Check if student has set a custom password (signed up directly or reset password)
    const [existingHash, existingProfile] = await Promise.all([
      getStudentPasswordHash(email),
      getStudentProfile(email),
    ]);

    // Validate custom password (once set, default UGHAM2026 is permanently rejected!)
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

    // Query registrations from PostgreSQL / fallback memory store
    const allRegistrations = await getRegistrations();

    // Find all registrations associated with this email (leader or member)
    const userRegistrations = allRegistrations.filter((reg: any) => {
      const isLeader = reg.leader_email?.toLowerCase() === email;
      const isMember = Array.isArray(reg.members) && reg.members.some(
        (m: any) => m.email?.toLowerCase() === email
      );
      return isLeader || isMember;
    });

    // Allow standalone signed-up users (with password or profile record) into the portal directly
    if (userRegistrations.length === 0) {
      if (existingHash || existingProfile) {
        return NextResponse.json({
          success: true,
          role: "participant",
          needsPasswordChange: false,
          redirectUrl: "/portal",
          user: {
            email,
            name: existingProfile?.name || email.split("@")[0],
            college: existingProfile?.college || "",
            department: existingProfile?.department || "",
            yearOfStudy: existingProfile?.yearOfStudy || "",
            registrations: [],
          },
        });
      }

      // Brand-new unregistered user with neither signup account nor event registration
      return NextResponse.json(
        {
          success: false,
          notRegistered: true,
          error: "Kindly register or sign up to access the portal.",
          message: "No account or squad registration was found for this email. Click Create Student Account (Sign Up) to enter right away, or register a squad.",
        },
        { status: 404 }
      );
    }

    // Extract student name & details (prefer updated profile values when present)
    const firstReg = userRegistrations[0];
    const memberObj = (firstReg.members || []).find((m: any) => m.email?.toLowerCase() === email);
    const studentName = existingProfile?.name || memberObj?.name || firstReg.leader_name || email.split("@")[0];
    const collegeName = existingProfile?.college || firstReg.college_name || "";
    const department = existingProfile?.department || firstReg.department || "";
    const yearOfStudy = existingProfile?.yearOfStudy || firstReg.year_of_study || "";

    return NextResponse.json({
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
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to process login" },
      { status: 500 }
    );
  }
}
