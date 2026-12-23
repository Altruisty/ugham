import { NextResponse } from "next/server";
import { getRegistrations, saveRoundSubmission } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { isValidHttpUrl } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = requireSession(req);
  if (auth.error) return auth.error;
  try {
    const { id, roundNumber, primaryLink, secondaryLink, domain, problemStatement, drivePublicConfirmed, notes } = await req.json();
    if (!id || !roundNumber || !primaryLink) {
      return NextResponse.json(
        { success: false, error: "Registration ID, round number, and primary link are required." },
        { status: 400 }
      );
    }

    if (!isValidHttpUrl(String(primaryLink)) || (secondaryLink && !isValidHttpUrl(String(secondaryLink)))) {
      return NextResponse.json(
        { success: false, error: "Submitted links must be valid http:// or https:// URLs." },
        { status: 400 }
      );
    }

    const allRegs = await getRegistrations();
    const target = allRegs.find((r) => r.id === id);
    if (!target) {
      return NextResponse.json({ success: false, error: "Registration record not found." }, { status: 404 });
    }

    const caller = auth.session.sub;
    const isTeamMember =
      (target.leader_email || "").toLowerCase() === caller ||
      (target.members || []).some((m) => (m.email || "").toLowerCase() === caller);

    if (auth.session.role !== "admin" && !isTeamMember) {
      return NextResponse.json(
        { success: false, error: "Forbidden: you can only submit links for your own team." },
        { status: 403 }
      );
    }

    const updated = await saveRoundSubmission(id, Number(roundNumber), {
      primaryLink: String(primaryLink).trim(),
      secondaryLink: secondaryLink ? String(secondaryLink).trim() : "",
      domain: domain ? String(domain).trim() : "",
      problemStatement: problemStatement ? String(problemStatement).trim() : "",
      drivePublicConfirmed: Boolean(drivePublicConfirmed),
      notes: notes ? String(notes).trim() : "",
      submittedAt: new Date().toISOString(),
    });

    if (!updated) {
      return NextResponse.json({ success: false, error: "Registration record not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, registration: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
