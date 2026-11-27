import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { completePasswordChange } from "@/lib/account-service";
import { hashPassword, validatePassword, verifyPassword } from "@/lib/passwords";
import { Action, Resource } from "@prisma/client";

export async function POST(req: NextRequest) {
  const auth = await authorize(Action.EDIT, Resource.SETTINGS);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (!currentPassword) {
    return NextResponse.json({ ok: false, error: "Current password is required." }, { status: 400 });
  }
  const passwordError = validatePassword(newPassword);
  if (passwordError) return NextResponse.json({ ok: false, error: passwordError }, { status: 400 });
  if (newPassword !== confirmPassword) {
    return NextResponse.json({ ok: false, error: "New passwords do not match." }, { status: 400 });
  }

  const current = await verifyPassword(currentPassword, auth.user.passwordHash);
  const temporaryRequest = await db.passwordRequest.findFirst({
    where: {
      userId: auth.user.id,
      status: "TEMP_PASSWORD_ISSUED",
      activeKey: auth.user.id,
      temporaryPasswordExpiresAt: { gt: new Date() },
    },
  });
  const temporary = temporaryRequest?.temporaryPasswordHash
    ? await verifyPassword(currentPassword, temporaryRequest.temporaryPasswordHash)
    : { valid: false, needsRehash: false };

  if (!current.valid && !temporary.valid) {
    return NextResponse.json({ ok: false, error: "Current password is incorrect." }, { status: 400 });
  }
  if (newPassword === currentPassword) {
    return NextResponse.json({ ok: false, error: "New password must differ from the current password." }, { status: 400 });
  }

  await completePasswordChange(auth.user.id, await hashPassword(newPassword));
  await writeAudit({
    userId: auth.user.id,
    username: auth.user.username,
    role: auth.user.role,
    action: Action.EDIT,
    resource: Resource.SETTINGS,
    resourceId: auth.user.id,
    verdict: "ALLOW",
    reason: "PASSWORD CHANGED — credential metadata omitted",
  });
  return NextResponse.json({ ok: true });
}
