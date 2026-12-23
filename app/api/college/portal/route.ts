import { NextResponse } from "next/server";
import { getRegistrations } from "@/lib/db";
import { getStudentProfilesByEmails } from "@/lib/studentProfile";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = requireRole(req, ["college", "admin"]);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const requestedCollege = searchParams.get("collegeName") || "";
    const collegeName =
      auth.session.role === "college"
        ? auth.session.collegeName || ""
        : requestedCollege;

    if (!collegeName.trim()) {
      return NextResponse.json(
        { success: false, error: "collegeName query parameter is required" },
        { status: 400 }
      );
    }

    if (
      auth.session.role === "college" &&
      requestedCollege.trim() &&
      requestedCollege.trim().toLowerCase() !== collegeName.trim().toLowerCase()
    ) {
      return NextResponse.json(
        { success: false, error: "Forbidden: you can only view your own college portal." },
        { status: 403 }
      );
    }

    const cleanCollege = collegeName.trim().toLowerCase();
    const allRegistrations = await getRegistrations();

    // Match registrations from this college
    const collegeTeams = allRegistrations.filter((r) => {
      const regCollege = (r.college_name || "").trim().toLowerCase();
      return (
        regCollege === cleanCollege ||
        regCollege.includes(cleanCollege) ||
        cleanCollege.includes(regCollege)
      );
    });

    const totalStudents = collegeTeams.reduce((sum, t) => sum + (t.team_size || 0), 0);
    const totalAmount = collegeTeams.reduce((sum, t) => sum + (t.amount_paid || 0), 0);

    const internshipSelectedTeams = collegeTeams.filter((t) => t.internship_selected);
    const teamsWithFeedback = collegeTeams.filter((t) => !!t.jury_feedback);

    const memberEmails: string[] = [];
    collegeTeams.forEach((t) => {
      if (t.leader_email) memberEmails.push(t.leader_email);
      (t.members || []).forEach((m) => {
        if (m.email) memberEmails.push(m.email);
      });
    });
    const studentProfiles = await getStudentProfilesByEmails(memberEmails);

    return NextResponse.json({
      success: true,
      collegeName,
      totalTeams: collegeTeams.length,
      totalStudents,
      totalAmount,
      teams: collegeTeams,
      studentProfiles,
      internshipSelectedTeams,
      teamsWithFeedback,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
