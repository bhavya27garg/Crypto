// /api/courses — list (VIEW) and create (ADD).
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { Action, Resource } from "@prisma/client";

export async function GET() {
  const auth = await authorize(Action.VIEW, Resource.COURSES);
  if (!auth.ok) return auth.response;
  const courses = await db.course.findMany({ orderBy: { code: "asc" } });
  return NextResponse.json({ ok: true, courses });
}

export async function POST(req: NextRequest) {
  const auth = await authorize(Action.ADD, Resource.COURSES);
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => ({}));
  const { code, title, instructor, credits } = body as Record<string, unknown>;
  if (!code || !title || !instructor) {
    return NextResponse.json(
      { ok: false, error: "code, title and instructor are required." },
      { status: 400 }
    );
  }
  try {
    const course = await db.course.create({
      data: {
        code: String(code),
        title: String(title),
        instructor: String(instructor),
        credits: Number(credits) || 3,
      },
    });
    return NextResponse.json({ ok: true, course });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
