import { NextResponse } from "next/server";
import { getEventDisplayName, getRegistrations, updateTeamStatus } from "@/lib/db";
import { sendMail, logBrevoDispatch } from "@/lib/email";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { teamId } = await req.json();
    if (!teamId) {
      return NextResponse.json({ success: false, error: "teamId is required." }, { status: 400 });
    }

    const regs = await getRegistrations();
    const team = regs.find((r) => r.id === teamId);
    if (!team) {
      return NextResponse.json({ success: false, error: "Team not found." }, { status: 404 });
    }

    const eventTitle = getEventDisplayName(team.event_name);
    const certTitle =
      team.certificate_title ||
      `${eventTitle} — Official Certificate`;

    const members =
      Array.isArray(team.members) && team.members.length > 0
        ? team.members
        : [{ name: team.leader_name, email: team.leader_email, role: "Leader" }];

    let sentCount = 0;
    for (const m of members) {
      if (!m.email) continue;
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5ccff; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #6200EA, #C000D8); color: #fff; padding: 24px 28px;">
            <h2 style="margin: 0; font-size: 22px;">Your UGHAM Certificate Is Ready!</h2>
            <p style="margin: 6px 0 0; opacity: 0.9;">${eventTitle}</p>
          </div>
          <div style="padding: 24px 28px; color: #1e293b; line-height: 1.6;">
            <p>Hi <strong>${m.name}</strong>,</p>
            <p>Your official certificate for squad <strong>${team.team_name}</strong> (${team.id}) has been issued/re-sent:</p>
            <div style="background: #f5edff; border: 1px solid #e5ccff; border-radius: 12px; padding: 14px 18px; margin: 16px 0;">
              <strong style="color: #350080;">${certTitle}</strong>
            </div>
            <p>Log in to your UGHAM Student Portal and visit <strong>Profile → My Certificates</strong> to view and download your verified certificate.</p>
            <p style="margin-top: 20px; font-size: 13px; color: #64748b;">— Team UGHAM</p>
          </div>
        </div>
      `;
      const res = await sendMail({
        to: m.email,
        subject: `Certificate Issued: ${certTitle} — ${team.team_name}`,
        html,
      });
      logBrevoDispatch({
        recipientEmail: m.email,
        recipientName: m.name,
        subject: `Certificate Issued: ${certTitle} — ${team.team_name}`,
        type: "Certificate Dispatch",
        eventName: eventTitle,
        teamName: team.team_name,
        status: res.success ? "sent" : "failed",
        messageId: res.messageId,
      });
      if (res.success) sentCount++;
    }

    await updateTeamStatus(team.id, {
      certificate_issued: true,
      certificate_title: certTitle,
      certificate_issued_at: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      sentCount,
      message: `Certificate email re-sent to ${sentCount} member(s) of ${team.team_name}.`,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "Failed to resend certificate." }, { status: 500 });
  }
}
