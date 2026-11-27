// /api/students — list (VIEW) and create (ADD).
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { Action, Resource } from "@prisma/client";

export async function GET() {
  const auth = await authorize(Action.VIEW, Resource.STUDENTS);
  if (!auth.ok) return auth.response;

  const students = await db.student.findMany({ orderBy: { rollNo: "asc" } });
  return NextResponse.json({ ok: true, students });
}

export async function POST(req: NextRequest) {
  const auth = await authorize(Action.ADD, Resource.STUDENTS);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const { rollNo, name, course, year, grade } = body as Record<string, unknown>;

  if (!rollNo || !name || !course) {
    return NextResponse.json(
      { ok: false, error: "rollNo, name and course are required." },
      { status: 400 }
    );
  }

  try {
    const student = await db.student.create({
      data: {
        rollNo: String(rollNo),
        name: String(name),
        course: String(course),
        year: Number(year) || 1,
        grade: String(grade ?? "-"),
      },
    });
    return NextResponse.json({ ok: true, student });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: (e as Error).message },
      { status: 400 }
    );
  }
}
