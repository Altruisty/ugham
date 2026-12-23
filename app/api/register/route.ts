import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getRegistrations,
  saveRegistration,
  updateEmailStatus,
  RegistrationRecord,
  TeamMember,
  deriveTeamCode,
  deriveCheckinId,
} from "@/lib/db";
import { sendMemberWelcomeEmail, sendSequentialEmails } from "@/lib/email";
import { getEventEditions } from "@/lib/editions";
import { safeCompare } from "@/lib/password";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";
import { isValidEmail, isValidPhone } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit({ key: `register:${ip}`, limit: 15, windowMs: 15 * 60 * 1000 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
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
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      teamCategory,
      customFields,
    } = body;

    const editions = await getEventEditions();
    const matchedEdition = editions.find((e) => e.slug === eventName);
    const domainRequired = matchedEdition?.metadata?.requireDomain !== false;
    const effectiveDomain = (domain || (!domainRequired ? "General Track" : "")).trim();

    if (!eventName || !teamName || !leaderName || !leaderEmail || !mobile || !collegeName || !yearOfStudy || !department || (domainRequired && !effectiveDomain)) {
      return NextResponse.json(
        { error: "Missing required fields. Please fill in all fields." },
        { status: 400 }
      );
    }

    if (!isValidEmail(leaderEmail) || !isValidPhone(mobile)) {
      return NextResponse.json(
        { error: "Please provide a valid leader email address and 10-digit mobile number." },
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
    const feeAmount = matchedEdition?.feeAmount ?? (isShePitch ? 99 : 299);
    const parsedSize = Number(teamSize);

    if (!Number.isInteger(parsedSize) || parsedSize < minSize || parsedSize > maxSize) {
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

    // Server-computed authoritative fee
    const amountPaid = pricingMode === "per_member" ? parsedSize * feeAmount : feeAmount;
    const expectedPaise = Math.round(amountPaid * 100);

    // Mandatory server-side Razorpay verification
    const rzpKeyId = (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "").trim();
    const rzpKeySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
    const verifiedOrderId = String(razorpay_order_id || "").trim();
    const verifiedPaymentId = String(razorpay_payment_id || paymentId || "").trim();
    const verifiedSignature = String(razorpay_signature || "").trim();

    if (!rzpKeyId || !rzpKeySecret) {
      return NextResponse.json(
        { error: "Payment verification is not configured on the server." },
        { status: 500 }
      );
    }

    if (!verifiedOrderId || !verifiedPaymentId || !verifiedSignature) {
      return NextResponse.json(
        { error: "Payment verification failed: missing Razorpay order, payment ID, or signature." },
        { status: 400 }
      );
    }

    const expectedSignature = crypto
      .createHmac("sha256", rzpKeySecret)
      .update(`${verifiedOrderId}|${verifiedPaymentId}`)
      .digest("hex");

    if (!safeCompare(expectedSignature, verifiedSignature)) {
      return NextResponse.json(
        { error: "Payment verification failed: invalid Razorpay signature." },
        { status: 401 }
      );
    }

    // Verify captured/authorized status & exact amount directly with Razorpay API
    try {
      const authHeader = Buffer.from(`${rzpKeyId}:${rzpKeySecret}`).toString("base64");
      const payRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(verifiedPaymentId)}`, {
        headers: { Authorization: `Basic ${authHeader}` },
      });
      if (!payRes.ok) {
        return NextResponse.json(
          { error: "Unable to confirm payment status with Razorpay." },
          { status: 402 }
        );
      }
      const payData = await payRes.json();
      if (
        payData.order_id !== verifiedOrderId ||
        Number(payData.amount) !== expectedPaise ||
        String(payData.currency || "").toUpperCase() !== "INR" ||
        (payData.status !== "captured" && payData.status !== "authorized")
      ) {
        return NextResponse.json(
          { error: "Payment details do not match this registration fee or order." },
          { status: 402 }
        );
      }
    } catch {
      return NextResponse.json(
        { error: "Payment gateway verification error. Please contact support with your payment ID." },
        { status: 502 }
      );
    }

    // Prevent duplicate payment IDs & replay attacks
    const existingRegs = await getRegistrations();
    if (existingRegs.some((r) => r.payment_id && r.payment_id === verifiedPaymentId)) {
      return NextResponse.json(
        { error: "This Razorpay payment has already been used for a registration." },
        { status: 409 }
      );
    }

    // Assemble team members
    const allMembers: TeamMember[] = [
      { name: leaderName, email: leaderEmail, phone: mobile, role: "Leader" },
      ...(Array.isArray(members) ? members : []),
    ];

    for (let i = 0; i < allMembers.length; i++) {
      if (!allMembers[i].email || !isValidEmail(allMembers[i].email)) {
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
      team_size: parsedSize,
      amount_paid: amountPaid,
      payment_id: verifiedPaymentId,
      members: allMembers,
      custom_fields: customFields && typeof customFields === "object" ? customFields : undefined,
      email_status: "sending",
      created_at: new Date().toISOString(),
    };

    await saveRegistration(record);

    (async () => {
      try {
        const tasks = allMembers.map(
          (m) => () =>
            sendMemberWelcomeEmail(record, m, {
              eventTitle: matchedEdition?.title,
              regMailNote: matchedEdition?.metadata?.regMailNote,
            })
        );
        const results = await sendSequentialEmails(tasks, 300);
        const allSuccess = results.every((r) => r.success);
        await updateEmailStatus(record.id, allSuccess ? "sent" : "failed");
      } catch (err) {
        console.error("Error in background email dispatch:", err);
        await updateEmailStatus(record.id, "failed");
      }
    })();

    return NextResponse.json({
      success: true,
      registrationId: regId,
      eventName: matchedEdition?.title || (isShePitch ? "ShePitch" : "HackPick"),
      teamName,
      amountPaid,
      members: allMembers.map((m) => ({
        name: m.name,
        email: m.email,
        username: m.email,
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
