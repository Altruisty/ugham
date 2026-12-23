import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getRegistrations, TeamMember } from "@/lib/db";
import { getEventEditions } from "@/lib/editions";
import { safeCompare } from "@/lib/password";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";
import { isValidEmail, isValidPhone } from "@/lib/validation";
import { finalizeVerifiedRegistration } from "@/lib/registrationFinalize";
import { getPendingRegistration } from "@/lib/pendingRegistrations";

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

    // Prevent duplicate payment IDs & replay attacks.
    // If the webhook already created the registration for this exact order_id + leaderEmail, return it idempotently!
    const existingRegs = await getRegistrations();
    const existingByPayment = existingRegs.find((r) => r.payment_id && r.payment_id === verifiedPaymentId);
    if (existingByPayment) {
      const pending = await getPendingRegistration(verifiedOrderId);
      const isSameOrder =
        pending &&
        pending.paymentId === verifiedPaymentId &&
        existingByPayment.leader_email.toLowerCase() === String(leaderEmail).trim().toLowerCase();
      if (isSameOrder) {
        return NextResponse.json({
          success: true,
          alreadyCreated: true,
          registrationId: existingByPayment.id,
          eventName: matchedEdition?.title || (isShePitch ? "ShePitch" : "HackPick"),
          teamName: existingByPayment.team_name,
          amountPaid: existingByPayment.amount_paid,
          members: (existingByPayment.members || []).map((m) => ({
            name: m.name,
            email: m.email,
            username: m.email,
          })),
        });
      }
      return NextResponse.json(
        { error: "This Razorpay payment has already been used for a registration." },
        { status: 409 }
      );
    }

    // Validate member emails
    const extraMembers: TeamMember[] = Array.isArray(members) ? members : [];
    const allMembersCheck: TeamMember[] = [
      { name: leaderName, email: leaderEmail, phone: mobile, role: "Leader" },
      ...extraMembers,
    ];
    for (let i = 0; i < allMembersCheck.length; i++) {
      if (!allMembersCheck[i].email || !isValidEmail(allMembersCheck[i].email)) {
        return NextResponse.json(
          { error: `Valid email is required for all members (Member ${i + 1}).` },
          { status: 400 }
        );
      }
    }

    const finalized = await finalizeVerifiedRegistration({
      draft: {
        eventName,
        track: isShePitch || (matchedEdition?.tracks && matchedEdition.tracks.length > 0) ? track : undefined,
        teamCategory:
          teamCategory === "Women's Only Team" || teamCategory === "Regular Team"
            ? teamCategory
            : undefined,
        domain: effectiveDomain,
        teamName,
        leaderName,
        leaderEmail,
        mobile,
        collegeName,
        yearOfStudy,
        department,
        teamSize: parsedSize,
        members: extraMembers,
        customFields: customFields && typeof customFields === "object" ? customFields : undefined,
      },
      paymentId: verifiedPaymentId,
      orderId: verifiedOrderId,
      amountPaid,
      edition: matchedEdition || null,
    });

    return NextResponse.json({
      success: true,
      alreadyCreated: !finalized.created,
      registrationId: finalized.registration.id,
      eventName: matchedEdition?.title || (isShePitch ? "ShePitch" : "HackPick"),
      teamName: finalized.registration.team_name,
      amountPaid: finalized.registration.amount_paid,
      members: finalized.registration.members.map((m) => ({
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
