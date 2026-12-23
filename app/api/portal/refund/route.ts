import { NextResponse } from "next/server";
import { createRefundRequest, getRefundRequests, getRegistrations } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

function isBeforeRound1Start(eventName: string): boolean {
  const isSp = String(eventName || "").toLowerCase().includes("shepitch");
  const r1StartIso = isSp ? "2027-03-01T09:00:00+05:30" : "2027-01-22T09:00:00+05:30";
  return Date.now() < new Date(r1StartIso).getTime();
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const email = (searchParams.get("email") || "").trim().toLowerCase();
    const all = await getRefundRequests();
    if (!email) {
      return NextResponse.json({ success: true, refunds: all });
    }
    const allRegs = await getRegistrations();
    const studentRegIds = new Set(
      allRegs
        .filter(
          (r) =>
            (r.leader_email || "").toLowerCase() === email ||
            (r.members || []).some((m) => (m.email || "").toLowerCase() === email)
        )
        .map((r) => r.id)
    );
    const filtered = all.filter(
      (rf) => studentRegIds.has(rf.registrationId) || rf.leaderEmail.toLowerCase() === email
    );
    return NextResponse.json({ success: true, refunds: filtered });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit({ key: `refund:${ip}`, limit: 10, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: `Too many refund requests. Please retry in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const { registrationId, reason, notes, upiId } = await req.json();
    if (!registrationId || !reason || !upiId) {
      return NextResponse.json(
        { success: false, error: "Event selection, reason, and UPI ID are required." },
        { status: 400 }
      );
    }

    const cleanUpi = String(upiId).trim();
    if (!cleanUpi.includes("@") || cleanUpi.length < 5) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid UPI ID (e.g., name@okaxis)." },
        { status: 400 }
      );
    }

    const allRegs = await getRegistrations();
    const reg = allRegs.find((r) => r.id === registrationId);
    if (!reg) {
      return NextResponse.json({ success: false, error: "Registration not found." }, { status: 404 });
    }

    if (!isBeforeRound1Start(reg.event_name)) {
      return NextResponse.json(
        { success: false, error: "Refund requests are closed because Round 1 has already started." },
        { status: 400 }
      );
    }

    const result = await createRefundRequest({
      registrationId,
      reason: String(reason),
      notes: notes ? String(notes) : undefined,
      upiId: cleanUpi,
      requestedBy: "student",
    });

    if (!result.ok) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      refund: result.refund,
      message: "Refund request submitted successfully. Our finance team will process it shortly.",
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
