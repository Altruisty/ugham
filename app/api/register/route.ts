import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { saveRegistration, updateEmailStatus, getRegistrations, RegistrationRecord, TeamMember, deriveTeamCode, deriveCheckinId } from "@/lib/db";
import { pgPool, isPgAvailable, markPgHealthy, markPgUnavailable } from "@/lib/pgPool";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { sendMemberWelcomeEmail, sendSequentialEmails } from "@/lib/email";
import { getEventEditions } from "@/lib/editions";

export const dynamic = "force-dynamic";
export const maxDuration = 45;

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit({ key: `register:${ip}`, limit: 15, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many registration requests. Please retry in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();

    const {
      eventName,
      track,
      domain,
      teamName,
      leaderName,
      leaderEmail,
      mobile,
      collegeName,
      yearOfStudy,
      department,
      teamSize,
      members,
      paymentId,
      teamCategory,
      customFields,
    } = body;

    const editions = await getEventEditions();
    const matchedEdition = editions.find((e) => e.slug === eventName);
    const domainRequired = matchedEdition?.metadata?.requireDomain !== false;
    const effectiveDomain = (domain || (!domainRequired ? "General Track" : "")).trim();

    // Validation
    if (!eventName || !teamName || !leaderName || !leaderEmail || !mobile || !collegeName || !yearOfStudy || !department || (domainRequired && !effectiveDomain)) {
      return NextResponse.json(
        { error: "Missing required fields. Please fill in all fields." },
        { status: 400 }
      );
    }

    if (matchedEdition && (matchedEdition.status !== "active" || matchedEdition.registrationClosed)) {
      return NextResponse.json(
        { error: `Registrations for ${matchedEdition.title} are currently stopped.` },
        { status: 403 }
      );
    }

    const isShePitch =
      matchedEdition?.series === "shepitch_chennai" ||
      matchedEdition?.series === "shepitch_coimbatore" ||
      eventName === "shepitch" ||
      eventName.startsWith("shepitch_");

    const minSize = matchedEdition?.teamSizeMin ?? (isShePitch ? 3 : 2);
    const maxSize = matchedEdition?.teamSizeMax ?? (isShePitch ? 4 : 3);
    const pricingMode = matchedEdition?.pricingMode ?? (isShePitch ? "per_member" : "flat_team");
    const feeAmount = matchedEdition?.feeAmount ?? (isShePitch ? 99 : 199);

    if (teamSize < minSize || teamSize > maxSize) {
      return NextResponse.json(
        { error: `${matchedEdition?.title || eventName} requires ${minSize} to ${maxSize} team members.` },
        { status: 400 }
      );
    }

    if (isShePitch) {
      const allowedTracks =
        matchedEdition?.tracks && matchedEdition.tracks.length > 0
          ? matchedEdition.tracks
          : ["Project Pitch", "Idea Pitch"];
      if (!track || !allowedTracks.includes(track)) {
        return NextResponse.json(
          { error: `Please select a valid track (${allowedTracks.join(" or ")}).` },
          { status: 400 }
        );
      }
    }

    // Pricing calculation (always server-side authoritative)
    const amountPaid = pricingMode === "per_member" ? teamSize * feeAmount : feeAmount;

    // Server-side Razorpay signature verification (mandatory in live mode or when RAZORPAY_ENFORCE_SIGNATURE=true)
    const rzpOrderId = String(body.razorpay_order_id || "").trim();
    const rzpSignature = String(body.razorpay_signature || "").trim();
    const keyId = (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "").trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
    const isTestMode = !keyId || keyId.startsWith("rzp_test_");
    const enforceSignature = process.env.RAZORPAY_ENFORCE_SIGNATURE === "true" || !isTestMode;
    const isSandboxMock = isTestMode && String(paymentId || "").startsWith("RZP_TEST_SANDBOX_");

    if (enforceSignature && !isSandboxMock) {
      if (!rzpOrderId || !rzpSignature || !paymentId || !keySecret) {
        return NextResponse.json(
          { error: "Verified Razorpay order ID and signature are required to complete registration." },
          { status: 400 }
        );
      }
    }

    if (rzpOrderId && rzpSignature && paymentId && keySecret) {
      const expected = crypto
        .createHmac("sha256", keySecret)
        .update(`${rzpOrderId}|${paymentId}`)
        .digest("hex");
      const a = Buffer.from(expected, "utf8");
      const b = Buffer.from(rzpSignature, "utf8");
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return NextResponse.json(
          { error: "Invalid payment signature verification. Registration rejected." },
          { status: 400 }
        );
      }

      // Reconcile amount against server-recorded pending order if available
      if (pgPool && isPgAvailable()) {
        try {
          const orderRow = await pgPool.query(
            `SELECT amount_paise FROM pending_registrations WHERE order_id = $1 LIMIT 1`,
            [rzpOrderId]
          );
          if (orderRow.rows.length > 0) {
            const expectedPaise = Math.round(amountPaid * 100);
            if (Number(orderRow.rows[0].amount_paise) !== expectedPaise) {
              return NextResponse.json(
                { error: "Payment amount does not match the official registration fee." },
                { status: 400 }
              );
            }
          }
          markPgHealthy();
        } catch (err: any) {
          markPgUnavailable(err);
        }
      }
    }

    // Prevent duplicate payment IDs / double registrations
    if (paymentId && !String(paymentId).startsWith("RZP_MOCK_")) {
      let isDuplicate = false;
      if (pgPool && isPgAvailable()) {
        try {
          const dup = await pgPool.query(
            `SELECT id FROM event_registrations WHERE payment_id = $1 LIMIT 1`,
            [String(paymentId)]
          );
          markPgHealthy();
          if (dup.rows.length > 0) isDuplicate = true;
        } catch (err: any) {
          markPgUnavailable(err);
        }
      } else {
        const all = await getRegistrations();
        isDuplicate = all.some((r) => r.payment_id === paymentId);
      }
      if (isDuplicate) {
        return NextResponse.json(
          { error: "This payment reference has already been registered." },
          { status: 409 }
        );
      }
    }

    // Assemble team members
    const allMembers: TeamMember[] = [
      { name: leaderName, email: leaderEmail, phone: mobile, role: "Leader" },
      ...(Array.isArray(members) ? members : []),
    ];

    // Ensure all member emails are present
    for (let i = 0; i < allMembers.length; i++) {
      if (!allMembers[i].email || !allMembers[i].email.includes("@")) {
        return NextResponse.json(
          { error: `Valid email is required for all members (Member ${i + 1}).` },
          { status: 400 }
        );
      }
    }

    const regId = "UGH-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).substring(2, 6).toUpperCase();
    const isHackpick = eventName === "hackpick" || eventName.startsWith("hackpick") || matchedEdition?.series === "hackpick";
    const resolvedCategory =
      teamCategory === "Women's Only Team" || teamCategory === "Regular Team"
        ? teamCategory
        : isHackpick
          ? "Regular Team"
          : undefined;

    const record: RegistrationRecord = {
      id: regId,
      event_name: eventName,
      track: isShePitch || (matchedEdition?.tracks && matchedEdition.tracks.length > 0) ? track : undefined,
      team_category: resolvedCategory,
      team_code: deriveTeamCode(regId, eventName),
      checkin_id: deriveCheckinId(regId),
      domain: effectiveDomain,
      team_name: teamName,
      leader_name: leaderName,
      leader_email: leaderEmail,
      mobile,
      college_name: collegeName,
      year_of_study: yearOfStudy,
      department,
      team_size: teamSize,
      amount_paid: amountPaid,
      payment_id: paymentId || "RZP_MOCK_" + Date.now(),
      members: allMembers,
      custom_fields: customFields && typeof customFields === "object" ? customFields : undefined,
      email_status: "sending",
      created_at: new Date().toISOString(),
    };

    // Save to Database first
    await saveRegistration(record);

    // Mark server-recorded Razorpay order completed (idempotent reconciliation)
    if (rzpOrderId && pgPool && isPgAvailable()) {
      try {
        await pgPool.query(
          `UPDATE pending_registrations
           SET status = 'completed', registration_id = $2, payment_id = $3, completed_at = CURRENT_TIMESTAMP
           WHERE order_id = $1`,
          [rzpOrderId, regId, record.payment_id]
        );
        markPgHealthy();
      } catch (err: any) {
        markPgUnavailable(err);
      }
    }

    // Vercel-safe email dispatch: await with bounded retries so serverless Lambdas never freeze mid-send.
    // Never throws or reverts registration if SMTP delivery fails.
    let emailStatus: "sent" | "failed" = "failed";
    try {
      const tasks = allMembers.map(
        (m) => () =>
          sendMemberWelcomeEmail(record, m, {
            eventTitle: matchedEdition?.title,
            regMailNote: matchedEdition?.metadata?.regMailNote,
          })
      );
      const results = await sendSequentialEmails(tasks, 150);
      emailStatus = results.every((r) => r.success) ? "sent" : "failed";
      await updateEmailStatus(record.id, emailStatus);
    } catch (err) {
      console.error("Error in welcome email dispatch:", err);
      await updateEmailStatus(record.id, "failed");
    }

    return NextResponse.json({
      success: true,
      registrationId: regId,
      eventName: eventName === "shepitch" ? "ShePitch" : "HackPick",
      teamName,
      amountPaid,
      emailStatus,
      defaultPassword: "UGHAM2026",
      members: allMembers.map((m) => ({
        name: m.name,
        email: m.email,
        username: m.email,
        password: "UGHAM2026",
      })),
    });
  } catch (err: any) {
    console.error("Registration error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to process registration" },
      { status: 500 }
    );
  }
}
