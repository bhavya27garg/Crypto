import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { accountView } from "@/lib/account-service";
import { hashPassword, normalizeUsername, validatePassword, validateUsername } from "@/lib/passwords";
import { Action, Resource } from "@prisma/client";

export async function GET() {
  const auth = await authorize(Action.VIEW, Resource.ACCOUNTS);
  if (!auth.ok) return auth.response;

  const accounts = await db.user.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json({ ok: true, accounts: accounts.map(accountView) });
}

export async function POST(req: NextRequest) {
  const auth = await authorize(Action.ADD, Resource.ACCOUNTS);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const username = typeof body.username === "string" ? normalizeUsername(body.username) : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const role = typeof body.role === "string" ? body.role : "";
  const password = typeof body.password === "string" ? body.password : "";

  const usernameError = validateUsername(username);
  if (usernameError) return NextResponse.json({ ok: false, error: usernameError }, { status: 400 });
  if (name.length < 2 || name.length > 80) {
    return NextResponse.json({ ok: false, error: "Display name must be 2-80 characters." }, { status: 400 });
  }
  if (!["ADMIN", "FACULTY", "STUDENT"].includes(role)) {
    return NextResponse.json({ ok: false, error: "Role must be Admin, Faculty, or Student." }, { status: 400 });
  }
  const passwordError = validatePassword(password);
  if (passwordError) return NextResponse.json({ ok: false, error: passwordError }, { status: 400 });

  try {
    const account = await db.user.create({
      data: {
        username,
        name,
        role: role as "ADMIN" | "FACULTY" | "STUDENT",
        passwordHash: await hashPassword(password),
        status: "ACTIVE",
        mustChangePassword: true,
      },
    });
    await writeAudit({
      userId: auth.user.id,
      username: auth.user.username,
      role: auth.user.role,
      action: Action.ADD,
      resource: Resource.ACCOUNTS,
      resourceId: account.id,
      verdict: "ALLOW",
      reason: `ACCOUNT CREATED — username=${account.username} role=${account.role}`,
    });
    return NextResponse.json({ ok: true, account: accountView(account) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ ok: false, error: "Username already exists." }, { status: 409 });
    }
    throw error;
  }
}
