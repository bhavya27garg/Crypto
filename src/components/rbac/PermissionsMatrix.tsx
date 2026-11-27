"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, X, Loader2, Table2 } from "lucide-react";
import { fetchPermissions } from "./api";
import type { PermissionMatrix } from "./types";
import { ROLE_COLORS } from "./types";

export function PermissionsMatrix() {
  const [matrix, setMatrix] = useState<PermissionMatrix | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const m = await fetchPermissions();
      if (alive) {
        setMatrix(m);
        setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading permissions matrix…
      </div>
    );
  }
  if (!matrix) {
    return <div className="text-center py-20 text-muted-foreground">Failed to load matrix.</div>;
  }

  const cellMap = new Map<string, boolean>();
  for (const c of matrix.cells) {
    cellMap.set(`${c.role}:${c.resource}:${c.action}`, c.allowed);
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Table2 className="h-4 w-4 text-amber-400" /> Permissions Matrix
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          The single source of truth. Every cell is a{" "}
          <span className="text-emerald-400 font-mono">(role, resource, action)</span>{" "}
          triple. Empty cells are <span className="text-red-400">DENY</span> by default —
          the least-privilege principle.
        </p>
      </div>

      <Card className="border-border/60 bg-card/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/30">
              <tr>
                <th className="text-left px-4 py-3 font-mono uppercase text-[10px] tracking-wider text-muted-foreground border-b border-border/60">
                  Role
                </th>
                <th className="text-left px-4 py-3 font-mono uppercase text-[10px] tracking-wider text-muted-foreground border-b border-border/60">
                  Resource
                </th>
                {matrix.actions.map((a) => (
                  <th key={a} className="px-3 py-3 text-center font-mono uppercase text-[10px] tracking-wider text-muted-foreground border-b border-border/60">
                    {matrix.labels.actions[a]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.roles.flatMap((role) =>
                matrix.resources.map((resource) => (
                  <tr key={`${role}-${resource}`} className="border-b border-border/30 last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={ROLE_COLORS[role]}>{role}</Badge>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className="font-mono text-muted-foreground">{resource}</span>
                      <div className="text-[11px] text-muted-foreground/70 mt-0.5">
                        {matrix.labels.resources[resource]}
                      </div>
                    </td>
                    {matrix.actions.map((a) => {
                      const allowed = cellMap.get(`${role}:${resource}:${a}`) ?? false;
                      return (
                        <td key={a} className="px-3 py-3 text-center">
                          {allowed ? (
                            <span className="inline-flex items-center justify-center h-7 w-7 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" title="ALLOW">
                              <Check className="h-4 w-4" />
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center h-7 w-7 rounded-md bg-red-500/10 text-red-400/70 border border-red-500/20" title="DENY (least privilege)">
                              <X className="h-4 w-4" />
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid sm:grid-cols-3 gap-3 text-xs">
        <Card className="border-border/60 bg-card/40 p-3">
          <div className="flex items-center gap-2 text-emerald-400 mb-1">
            <Check className="h-4 w-4" /> ALLOW
          </div>
          <p className="text-muted-foreground">
            Role explicitly holds this permission in <span className="font-mono">PERMISSIONS_MATRIX</span>.
          </p>
        </Card>
        <Card className="border-border/60 bg-card/40 p-3">
          <div className="flex items-center gap-2 text-red-400 mb-1">
            <X className="h-4 w-4" /> DENY
          </div>
          <p className="text-muted-foreground">
            Permission is not granted. Default-deny — least privilege.
          </p>
        </Card>
        <Card className="border-border/60 bg-card/40 p-3">
          <div className="flex items-center gap-2 text-amber-400 mb-1">
            <Table2 className="h-4 w-4" /> Verification
          </div>
          <p className="text-muted-foreground">
            The matrix is checked server-side on every request, never trusted from the client.
          </p>
        </Card>
      </div>
    </div>
  );
}
