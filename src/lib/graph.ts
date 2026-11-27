import { db } from "@/lib/db";
import {
  ACTION_LABELS,
  ALL_ACTIONS,
  ALL_RESOURCES,
  ALL_ROLES,
  PERMISSIONS_MATRIX,
  RESOURCE_LABELS,
  ROLE_LABELS,
} from "@/lib/rbac";

export async function getGraphPayload() {
  const allowed = ALL_ROLES.flatMap((role) =>
    ALL_RESOURCES.flatMap((resource) =>
      (PERMISSIONS_MATRIX[role]?.[resource] ?? []).map((action) => ({
        role,
        resource,
        action,
      })),
    ),
  );

  const cells = ALL_ROLES.flatMap((role) =>
    ALL_RESOURCES.flatMap((resource) =>
      ALL_ACTIONS.map((action) => ({
        role,
        resource,
        action,
        allowed: PERMISSIONS_MATRIX[role]?.[resource]?.includes(action) ?? false,
      })),
    ),
  );

  const audit = await db.auditLog.findMany({
    orderBy: { timestamp: "desc" },
    take: 100,
    select: {
      id: true,
      timestamp: true,
      username: true,
      role: true,
      action: true,
      resource: true,
      resourceId: true,
      verdict: true,
      reason: true,
    },
  });

  return {
    generatedAt: new Date().toISOString(),
    roles: ALL_ROLES,
    resources: ALL_RESOURCES,
    actions: ALL_ACTIONS,
    labels: {
      roles: ROLE_LABELS,
      resources: RESOURCE_LABELS,
      actions: ACTION_LABELS,
    },
    allowed,
    cells,
    audit,
    totals: {
      allowed: allowed.length,
      denied: cells.length - allowed.length,
      allowDecisions: audit.filter((entry) => entry.verdict === "ALLOW").length,
      denyDecisions: audit.filter((entry) => entry.verdict === "DENY").length,
    },
  };
}
