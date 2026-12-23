import { NextRequest, NextResponse } from "next/server";
import { getRegistrations, updateEmailStatus, getDatabaseStatus } from "@/lib/db";
import { sendMemberWelcomeEmail, sendSequentialEmails } from "@/lib/email";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const [list, dbStatus] = await Promise.all([
      getRegistrations(),
      getDatabaseStatus(),
    ]);
    return NextResponse.json({
      success: true,
      registrations: list,
      databaseStatus: dbStatus,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to fetch registrations" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const { registrationId, memberEmail, action } = body;

    if (action === "resendMemberEmail" && registrationId && memberEmail) {
      const list = await getRegistrations();
      const record = list.find((r) => r.id === registrationId);

      if (!record) {
        return NextResponse.json({ error: "Registration record not found" }, { status: 404 });
      }

      const member = record.members.find((m) => m.email.toLowerCase() === memberEmail.toLowerCase());
      if (!member) {
        return NextResponse.json({ error: "Squad member email not found" }, { status: 404 });
      }

      const res = await sendMemberWelcomeEmail(record, member);
      return NextResponse.json({
        success: res.success,
        messageId: res.messageId,
        simulated: res.simulated,
        error: res.error,
        status: res.success ? "sent" : "failed",
      });
    }

    if (action === "resendEmail") {
      const list = await getRegistrations();
      const record = list.find((r) => r.id === registrationId);

      if (!record) {
        return NextResponse.json(
          { error: "Registration not found" },
          { status: 404 }
        );
      }

      await updateEmailStatus(record.id, "sending");

      const tasks = record.members.map((m) => () => sendMemberWelcomeEmail(record, m));
      const results = await sendSequentialEmails(tasks, 300);
      const allSuccess = results.every((r) => r.success);

      const finalStatus = allSuccess ? "sent" : "failed";
      await updateEmailStatus(record.id, finalStatus);

      return NextResponse.json({ success: true, status: finalStatus });
    }

    if (action === "resendPendingEventEmails" && body.eventSlug) {
      const targetSlug = String(body.eventSlug).toLowerCase();
      const onlyUnsent = body.onlyUnsent !== false;
      const list = await getRegistrations();
      const matching = list.filter((r) => {
        if (r.id.startsWith("UGH-TEST-")) return false;
        const ev = (r.event_name || "").toLowerCase();
        const matchesEv =
          targetSlug === "shepitch_chennai"
            ? ev === "shepitch_chennai" || ev === "shepitch" || ev.startsWith("shepitch_chennai_edition_")
            : targetSlug === "shepitch_coimbatore"
            ? ev === "shepitch_coimbatore" || ev.startsWith("shepitch_coimbatore_edition_")
            : targetSlug === "hackpick"
            ? ev === "hackpick" || ev.startsWith("hackpick_edition_")
            : ev === targetSlug;
        if (!matchesEv) return false;
        if (!onlyUnsent) return true;
        return r.email_status !== "sent";
      });

      let sentCount = 0;
      let failedCount = 0;
      for (const record of matching) {
        const tasks = (record.members || []).map((m) => () => sendMemberWelcomeEmail(record, m));
        const results = await sendSequentialEmails(tasks, 180);
        const allOk = results.every((res) => res.success);
        await updateEmailStatus(record.id, allOk ? "sent" : "failed");
        if (allOk) sentCount += results.length;
        else failedCount += results.filter((res) => !res.success).length;
      }

      return NextResponse.json({
        success: true,
        processedTeams: matching.length,
        sentCount,
        failedCount,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
