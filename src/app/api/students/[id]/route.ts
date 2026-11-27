// /api/students/[id] — view, edit, delete a single student record.
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { Action, Resource } from "@prisma/client";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const auth = await authorize(Action.VIEW, Resource.STUDENTS);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  const student = await db.student.findUnique({ where: { id } });
  if (!student) {
    return NextResponse.json({ ok: false, error: "Student not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, student });
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  const auth = await authorize(Action.EDIT, Resource.STUDENTS);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  for (const key of ["rollNo", "name", "course", "grade"]) {
    if (typeof body[key] === "string") data[key] = body[key];
  }
  if (typeof body.year === "number") data.year = body.year;
  try {
    const student = await db.student.update({ where: { id }, data });
    return NextResponse.json({ ok: true, student });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: (e as Error).message },
      { status: 400 }
    );
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const auth = await authorize(Action.DELETE, Resource.STUDENTS);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  try {
    await db.student.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: (e as Error).message },
      { status: 400 }
    );
  }
}
