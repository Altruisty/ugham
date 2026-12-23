import { NextRequest, NextResponse } from "next/server";
import { saveRegistration, updateEmailStatus, RegistrationRecord, TeamMember, deriveTeamCode, deriveCheckinId } from "@/lib/db";
import { sendMemberWelcomeEmail, sendSequentialEmails } from "@/lib/email";
import { getEventEditions } from "@/lib/editions";

export async function POST(req: NextRequest) {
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

    // Pricing calculation
    const amountPaid = pricingMode === "per_member" ? teamSize * feeAmount : feeAmount;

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

    // Controlled background email dispatch via Brevo SMTP with rate limits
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
      eventName: eventName === "shepitch" ? "ShePitch" : "HackPick",
      teamName,
      amountPaid,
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
