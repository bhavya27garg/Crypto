// src/lib/audit.ts
// Audit log writer — authentication events and authorization verdicts are recorded.

import { db } from "@/lib/db";
import type { Role, Action, Resource, Verdict } from "@prisma/client";

export async function writeAudit({
  userId,
  username,
  role,
  action,
  resource,
  resourceId,
  verdict,
  reason,
}: {
  userId: string | null;
  username: string;
  role: Role | null;
  action: Action;
  resource: Resource;
  resourceId?: string | null;
  verdict: Verdict;
  reason: string;
}) {
  try {
    await db.auditLog.create({
      data: {
        userId,
        username,
        role,
        action,
        resource,
        resourceId: resourceId ?? null,
        verdict,
        reason,
      },
    });
  } catch (e) {
    // Audit logging must never break the request.
    console.error("[audit] write failed:", e);
  }
}

export async function writeUnauthenticatedAudit(
  action: Action,
  resource: Resource
) {
  await writeAudit({
    userId: null,
    username: "(anonymous)",
    role: null,
    action,
    resource,
    verdict: "DENY",
    reason: "DENIED: not authenticated",
  });
}
