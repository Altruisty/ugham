import { NextResponse } from "next/server";
import { getResendDispatchesAsync } from "@/lib/resendOtp";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const dispatches = await getResendDispatchesAsync();
    const totalSent = dispatches.filter((d) => d.status === "sent").length;
    const totalFailed = dispatches.filter((d) => d.status === "failed").length;
    const configured = Boolean((process.env.RESEND_API_KEY || "").trim());
    const fromAddress =
      process.env.RESEND_FROM_EMAIL ||
      process.env.EMAIL_FROM_ADDRESS ||
      "onboarding@resend.dev";

    return NextResponse.json({
      success: true,
      configured,
      fromAddress,
      totalSent,
      totalFailed,
      totalDispatched: dispatches.length,
      dispatches,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed loading Resend status." },
      { status: 500 }
    );
  }
}
