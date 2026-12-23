import { NextResponse } from "next/server";
import {
  completeRefundRequest,
  createRefundRequest,
  getEventDisplayName,
  getRefundRequests,
  getRegistrations,
} from "@/lib/db";
import { sendRefundConfirmationEmail } from "@/lib/email";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const refunds = await getRefundRequests();
    return NextResponse.json({ success: true, refunds });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const { action } = body;

    if (action === "initiate") {
      const { registrationId, reason, notes, upiId } = body;
      if (!registrationId || !upiId) {
        return NextResponse.json(
          { success: false, error: "Team and UPI ID are required." },
          { status: 400 }
        );
      }
      const created = await createRefundRequest({
        registrationId,
        reason: reason || "Admin-initiated refund",
        notes: notes || "",
        upiId: String(upiId).trim(),
        requestedBy: "admin",
      });
      if (!created.ok) {
        return NextResponse.json({ success: false, error: created.error }, { status: 400 });
      }
      return NextResponse.json({ success: true, refund: created.refund });
    }

    if (action === "complete") {
      const { refundId, paymentMethod, referenceId, amount } = body;
      if (!refundId || !paymentMethod || !referenceId) {
        return NextResponse.json(
          { success: false, error: "Refund ID, payment method, and transaction reference are required." },
          { status: 400 }
        );
      }

      const allRefunds = await getRefundRequests();
      const targetRefund = allRefunds.find((x) => x.id === refundId);
      if (!targetRefund) {
        return NextResponse.json({ success: false, error: "Refund request not found." }, { status: 404 });
      }

      const allRegs = await getRegistrations();
      const reg = allRegs.find((r) => r.id === targetRefund.registrationId);
      const finalAmount = amount !== undefined ? Number(amount) : targetRefund.amount;
      const eventDisplay = getEventDisplayName(targetRefund.eventName);

      // Email every member in the refunded team
      const recipientsMap = new Map<string, string>();
      if (reg?.leader_email) {
        recipientsMap.set(reg.leader_email.toLowerCase(), reg.leader_name || "Team Leader");
      }
      if (reg?.members) {
        for (const m of reg.members) {
          if (m.email) {
            recipientsMap.set(m.email.toLowerCase(), m.name || "Team Member");
          }
        }
      }
      if (recipientsMap.size === 0 && targetRefund.leaderEmail) {
        recipientsMap.set(targetRefund.leaderEmail.toLowerCase(), targetRefund.leaderName || "Participant");
      }

      let sentCount = 0;
      for (const [toEmail, name] of Array.from(recipientsMap.entries())) {
        const res = await sendRefundConfirmationEmail({
          toEmail,
          name,
          eventName: eventDisplay,
          teamName: targetRefund.teamName,
          amount: finalAmount,
          upiId: targetRefund.upiId,
          paymentMethod: String(paymentMethod),
          referenceId: String(referenceId),
          originalPaymentId: targetRefund.originalPaymentId,
          reason: targetRefund.reason,
        });
        if (res.success) sentCount++;
      }

      const completed = await completeRefundRequest({
        refundId,
        paymentMethod: String(paymentMethod),
        referenceId: String(referenceId),
        amount: finalAmount,
        emailSent: sentCount > 0,
      });

      if (!completed.ok) {
        return NextResponse.json({ success: false, error: completed.error }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        refund: completed.refund,
        registration: completed.registration,
        emailsSent: sentCount,
        totalRecipients: recipientsMap.size,
      });
    }

    return NextResponse.json({ success: false, error: "Invalid action." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
