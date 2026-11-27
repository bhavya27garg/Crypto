// /api/permissions — returns the permissions matrix for visualization.
import { NextResponse } from "next/server";
import {
  PERMISSIONS_MATRIX,
  ALL_ROLES,
  ALL_ACTIONS,
  ALL_RESOURCES,
  ROLE_LABELS,
  ACTION_LABELS,
  RESOURCE_LABELS,
} from "@/lib/rbac";
import { Action, Resource, Role } from "@prisma/client";
import { authorize } from "@/lib/auth";

export async function GET() {
  const auth = await authorize(Action.VIEW, Resource.PERMISSIONS);
  if (!auth.ok) return auth.response;

  const cells: Array<{
    role: Role;
    resource: Resource;
    action: Action;
    allowed: boolean;
  }> = [];
  for (const role of ALL_ROLES) {
    for (const resource of ALL_RESOURCES) {
      for (const action of ALL_ACTIONS) {
        const allowed =
          PERMISSIONS_MATRIX[role]?.[resource]?.includes(action) ?? false;
        cells.push({ role, resource, action, allowed });
      }
    }
  }
  return NextResponse.json({
    roles: ALL_ROLES,
    resources: ALL_RESOURCES,
    actions: ALL_ACTIONS,
    cells,
    labels: {
      roles: ROLE_LABELS,
      resources: RESOURCE_LABELS,
      actions: ACTION_LABELS,
    },
  });
}
