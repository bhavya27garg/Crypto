import { NextResponse } from "next/server";
import { authorize } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { ApiError, issueDirectReset } from "@/lib/account-service";
import { validatePassword } from "@/lib/passwords";
import { Action, Resource } from "@prisma/client";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const auth = await authorize(Action.EDIT, Resource.ACCOUNTS);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const temporaryPassword = typeof body.temporaryPassword === "string" ? body.temporaryPassword : "";
  const confirmTemporaryPassword = typeof body.confirmTemporaryPassword === "string" ? body.confirmTemporaryPassword : "";
  if (!temporaryPassword) {
    return NextResponse.json({ ok: false, error: "Temporary password is required." }, { status: 400 });
  }
  const passwordError = validatePassword(temporaryPassword);
  if (passwordError) {
    return NextResponse.json({ ok: false, error: passwordError }, { status: 400 });
  }
  if (temporaryPassword !== confirmTemporaryPassword) {
    return NextResponse.json({ ok: false, error: "Temporary passwords do not match." }, { status: 400 });
  }

  const { id } = await ctx.params;
  if (id === auth.user.id) {
    return NextResponse.json({ ok: false, error: "Use Settings to change your own password." }, { status: 400 });
  }

  try {
    const request = await issueDirectReset(id, auth.user.id, temporaryPassword);
    await writeAudit({
      userId: auth.user.id,
      username: auth.user.username,
      role: auth.user.role,
      action: Action.EDIT,
      resource: Resource.ACCOUNTS,
      resourceId: id,
      verdict: "ALLOW",
      reason: `TEMPORARY PASSWORD ISSUED — username=${request.user.username}`,
    });
    return NextResponse.json({
      ok: true,
      reset: true,
      expiresAt: request.temporaryPasswordExpiresAt?.toISOString() ?? null,
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: error.status });
    }
    throw error;
  }
}
