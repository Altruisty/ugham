import { NextResponse } from "next/server";
import { getStudentProfile, saveStudentProfile, StudentProfileData } from "@/lib/studentProfile";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = requireSession(req);
  if (auth.error) return auth.error;
  try {
    const url = new URL(req.url);
    const email = (url.searchParams.get("email") || auth.session.sub || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ success: false, error: "Email is required." }, { status: 400 });
    }
    if (
      auth.session.role !== "admin" &&
      auth.session.role !== "college" &&
      auth.session.sub !== email
    ) {
      return NextResponse.json(
        { success: false, error: "Forbidden: you can only view your own profile." },
        { status: 403 }
      );
    }
    const profile = await getStudentProfile(email);
    return NextResponse.json({ success: true, profile });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const auth = requireSession(req);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const email = (body?.email || auth.session.sub || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ success: false, error: "Email is required." }, { status: 400 });
    }
    if (auth.session.role !== "admin" && auth.session.sub !== email) {
      return NextResponse.json(
        { success: false, error: "Forbidden: you can only edit your own profile." },
        { status: 403 }
      );
    }

    const existing = await getStudentProfile(email);
    const payload: StudentProfileData = {
      email,
      name: (body.name ?? existing?.name ?? "").trim(),
      headline: (body.headline ?? existing?.headline ?? "Student Innovator & Builder").trim(),
      location: (body.location ?? existing?.location ?? "Tamil Nadu, India").trim(),
      college: (body.college ?? existing?.college ?? "").trim(),
      department: (body.department ?? existing?.department ?? "").trim(),
      yearOfStudy: (body.yearOfStudy ?? existing?.yearOfStudy ?? "").trim(),
      preferredDomain: (body.preferredDomain ?? existing?.preferredDomain ?? "AI & SaaS").trim(),
      bio: (body.bio ?? existing?.bio ?? "").trim(),
      avatarUrl: body.avatarUrl !== undefined ? body.avatarUrl : existing?.avatarUrl || "",
      skills: Array.isArray(body.skills) ? body.skills : existing?.skills || [],
      githubUrl: (body.githubUrl ?? existing?.githubUrl ?? "").trim(),
      linkedinUrl: (body.linkedinUrl ?? existing?.linkedinUrl ?? "").trim(),
      portfolioUrl: (body.portfolioUrl ?? existing?.portfolioUrl ?? "").trim(),
      otherUrl: (body.otherUrl ?? existing?.otherUrl ?? "").trim(),
      resumeName: body.resumeName !== undefined ? body.resumeName : existing?.resumeName || "",
      resumeDataUrl: body.resumeDataUrl !== undefined ? body.resumeDataUrl : existing?.resumeDataUrl || "",
      projects: Array.isArray(body.projects) ? body.projects : existing?.projects || [],
      highlights: Array.isArray(body.highlights) ? body.highlights : existing?.highlights || [],
      certificates: Array.isArray(body.certificates) ? body.certificates : existing?.certificates || [],
      workCalendar: Array.isArray(body.workCalendar) ? body.workCalendar : existing?.workCalendar || [],
      updatedAt: new Date().toISOString(),
    };

    const saved = await saveStudentProfile(payload);
    return NextResponse.json({ success: true, profile: saved });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
