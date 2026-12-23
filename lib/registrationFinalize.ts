import {
  deriveCheckinId,
  deriveTeamCode,
  getRegistrations,
  RegistrationRecord,
  saveRegistration,
  TeamMember,
  updateEmailStatus,
} from "./db";
import { EventEditionRecord } from "./editions";
import { sendMemberWelcomeEmail, sendSequentialEmails } from "./email";
import {
  markPendingRegistrationCompleted,
  RegistrationDraft,
} from "./pendingRegistrations";

export async function finalizeVerifiedRegistration(params: {
  draft: RegistrationDraft;
  paymentId: string;
  orderId?: string;
  amountPaid: number;
  edition?: EventEditionRecord | null;
}): Promise<{ created: boolean; registration: RegistrationRecord }> {
  const { draft, paymentId, orderId, amountPaid, edition } = params;

  // Idempotency guard: if this payment_id was already finalized (e.g. by webhook or browser retry), return existing record.
  const existingRegs = await getRegistrations();
  const existing = existingRegs.find((r) => r.payment_id && r.payment_id === paymentId);
  if (existing) {
    if (orderId) {
      await markPendingRegistrationCompleted({
        orderId,
        registrationId: existing.id,
        paymentId,
      }).catch(() => {});
    }
    return { created: false, registration: existing };
  }

  const isShePitch =
    edition?.series === "shepitch_chennai" ||
    edition?.series === "shepitch_coimbatore" ||
    draft.eventName === "shepitch" ||
    draft.eventName.startsWith("shepitch_");

  const isHackpick =
    draft.eventName === "hackpick" ||
    draft.eventName.startsWith("hackpick") ||
    edition?.series === "hackpick";

  const resolvedCategory =
    draft.teamCategory === "Women's Only Team" || draft.teamCategory === "Regular Team"
      ? (draft.teamCategory as "Women's Only Team" | "Regular Team")
      : isHackpick
      ? "Regular Team"
      : undefined;

  const allMembers: TeamMember[] = [
    { name: draft.leaderName, email: draft.leaderEmail, phone: draft.mobile, role: "Leader" },
    ...(Array.isArray(draft.members) ? draft.members : []),
  ];

  const regId =
    "UGH-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    Math.random().toString(36).substring(2, 6).toUpperCase();

  const record: RegistrationRecord = {
    id: regId,
    event_name: draft.eventName,
    track:
      isShePitch || (edition?.tracks && edition.tracks.length > 0)
        ? draft.track
        : undefined,
    team_category: resolvedCategory,
    team_code: deriveTeamCode(regId, draft.eventName),
    checkin_id: deriveCheckinId(regId),
    domain: draft.domain || "General Track",
    team_name: draft.teamName,
    leader_name: draft.leaderName,
    leader_email: draft.leaderEmail,
    mobile: draft.mobile,
    college_name: draft.collegeName,
    year_of_study: draft.yearOfStudy,
    department: draft.department,
    team_size: draft.teamSize,
    amount_paid: amountPaid,
    payment_id: paymentId,
    members: allMembers,
    custom_fields:
      draft.customFields && typeof draft.customFields === "object"
        ? draft.customFields
        : undefined,
    email_status: "sending",
    created_at: new Date().toISOString(),
  };

  await saveRegistration(record);

  if (orderId) {
    await markPendingRegistrationCompleted({
      orderId,
      registrationId: record.id,
      paymentId,
    }).catch(() => {});
  }

  // Dispatch welcome emails in background (skipped when DISABLE_EMAILS=true during automated tests)
  if (process.env.DISABLE_EMAILS !== "true") {
    (async () => {
      try {
        const tasks = allMembers.map(
          (m) => () =>
            sendMemberWelcomeEmail(record, m, {
              eventTitle: edition?.title,
              regMailNote: edition?.metadata?.regMailNote,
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
  } else {
    await updateEmailStatus(record.id, "sent").catch(() => {});
  }

  return { created: true, registration: record };
}
