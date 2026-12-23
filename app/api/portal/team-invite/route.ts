import { NextRequest, NextResponse } from "next/server";
import { createTeamInvite, getTeamInvites, respondTeamInvite } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = (searchParams.get("email") || "").trim().toLowerCase();
    const teamCode = (searchParams.get("teamCode") || "").trim().toUpperCase();

    const all = await getTeamInvites();
    const relevant = all.filter((inv) => {
      if (email) {
        if (inv.targetEmail.toLowerCase() === email || inv.fromEmail.toLowerCase() === email) {
          return true;
        }
      }
      if (teamCode && inv.teamCode.toUpperCase() === teamCode) {
        return true;
      }
      return !email && !teamCode;
    });

    return NextResponse.json({ success: true, invites: relevant });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action;

    if (action === "respond") {
      const { inviteId, decision } = body;
      if (!inviteId || (decision !== "accept" && decision !== "decline")) {
        return NextResponse.json({ success: false, error: "Invalid invite response." }, { status: 400 });
      }
      const res = await respondTeamInvite(String(inviteId), decision);
      if (!res.ok) return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      return NextResponse.json({ success: true, registration: res.registration });
    }

    if (action === "invite" || action === "request_join") {
      const res = await createTeamInvite({
        teamCode: String(body.teamCode || ""),
        kind: action === "invite" ? "invite" : "join_request",
        fromName: String(body.fromName || ""),
        fromEmail: String(body.fromEmail || ""),
        targetName: String(body.targetName || body.fromName || ""),
        targetEmail: String(body.targetEmail || ""),
        targetPhone: body.targetPhone ? String(body.targetPhone) : undefined,
      });
      if (!res.ok) return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      return NextResponse.json({ success: true, invite: res.invite });
    }

    return NextResponse.json({ success: false, error: "Unsupported team-invite action." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
