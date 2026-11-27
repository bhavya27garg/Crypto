import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { accountView } from "@/lib/account-service";
import { Action, Resource } from "@prisma/client";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const auth = await authorize(Action.EDIT, Resource.ACCOUNTS);
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const status = body.status;
  if (status !== "ACTIVE" && status !== "DEACTIVATED") {
    return NextResponse.json({ ok: false, error: "Status must be Active or Deactivated." }, { status: 400 });
  }

  const target = await db.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ ok: false, error: "Account not found." }, { status: 404 });

  if (status === "DEACTIVATED" && target.id === auth.user.id) {
    return NextResponse.json({ ok: false, error: "You cannot deactivate your own account." }, { status: 400 });
  }

  if (status === "DEACTIVATED" && target.role === "ADMIN" && target.status === "ACTIVE") {
    const activeAdministrators = await db.user.count({
      where: { role: "ADMIN", status: "ACTIVE" },
    });
    if (activeAdministrators <= 1) {
      return NextResponse.json({ ok: false, error: "The final active administrator cannot be deactivated." }, { status: 409 });
    }
  }

  const account = await db.user.update({ where: { id }, data: { status } });
  await writeAudit({
    userId: auth.user.id,
    username: auth.user.username,
    role: auth.user.role,
    action: Action.EDIT,
    resource: Resource.ACCOUNTS,
    resourceId: account.id,
    verdict: "ALLOW",
    reason: `ACCOUNT STATUS CHANGED — username=${account.username} status=${account.status}`,
  });
  return NextResponse.json({ ok: true, account: accountView(account) });
}
