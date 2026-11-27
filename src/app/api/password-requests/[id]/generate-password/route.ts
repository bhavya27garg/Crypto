import { NextResponse } from "next/server";
import { authorize } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { ApiError, issuePendingRequest, requestView } from "@/lib/account-service";
import { validatePassword } from "@/lib/passwords";
import { Action, Resource } from "@prisma/client";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const auth = await authorize(Action.EDIT, Resource.PASSWORD_REQUESTS);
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
  try {
    const request = await issuePendingRequest(id, auth.user.id, temporaryPassword);
    await writeAudit({
      userId: auth.user.id,
      username: auth.user.username,
      role: auth.user.role,
      action: Action.EDIT,
      resource: Resource.PASSWORD_REQUESTS,
      resourceId: request.id,
      verdict: "ALLOW",
      reason: `TEMPORARY PASSWORD ISSUED — username=${request.user.username}`,
    });
    return NextResponse.json({ ok: true, request: requestView(request) });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: error.status });
    }
    throw error;
  }
}
