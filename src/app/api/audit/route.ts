// /api/audit — Admin-only audit log reader.
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { Action, Resource } from "@prisma/client";

export async function GET(req: NextRequest) {
  const auth = await authorize(Action.VIEW, Resource.AUDIT);
  if (!auth.ok) return auth.response;

  const rawLimit = new URL(req.url).searchParams.get("limit");
  const limit = rawLimit === null ? 100 : Number(rawLimit);
  if (!Number.isInteger(limit)) {
    return NextResponse.json(
      { ok: false, error: "Limit must be an integer." },
      { status: 400 }
    );
  }

  const logs = await db.auditLog.findMany({
    orderBy: { timestamp: "desc" },
    take: Math.min(Math.max(limit, 1), 500),
    include: { user: { select: { name: true } } },
  });

  return NextResponse.json({
    ok: true,
    logs: logs.map((log) => ({
      id: log.id,
      timestamp: log.timestamp.toISOString(),
      username: log.username,
      role: log.role,
      action: log.action,
      resource: log.resource,
      resourceId: log.resourceId,
      verdict: log.verdict,
      reason: log.reason,
    })),
  });
}
