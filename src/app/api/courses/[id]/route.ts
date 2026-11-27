// /api/courses/[id] — view, edit, delete a single course record.
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { Action, Resource } from "@prisma/client";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const auth = await authorize(Action.VIEW, Resource.COURSES);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  const course = await db.course.findUnique({ where: { id } });
  if (!course) {
    return NextResponse.json({ ok: false, error: "Course not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, course });
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  const auth = await authorize(Action.EDIT, Resource.COURSES);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  for (const key of ["code", "title", "instructor"]) {
    if (typeof body[key] === "string") data[key] = body[key];
  }
  if (typeof body.credits === "number") data.credits = body.credits;
  try {
    const course = await db.course.update({ where: { id }, data });
    return NextResponse.json({ ok: true, course });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const auth = await authorize(Action.DELETE, Resource.COURSES);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  try {
    await db.course.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
