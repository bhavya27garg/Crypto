"use client";

import { useEffect, useState } from "react";
import {
  Table, TableHeader, TableRow, TableHead, TableBody, TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RefreshCw, Loader2, CheckCircle2, XCircle, Shield } from "lucide-react";
import { fetchAuditLog } from "./api";
import type { AuditEntry } from "./types";
import { ROLE_COLORS, VERDICT_STYLES } from "./types";

function fmtTime(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function AuditLog() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "ALLOW" | "DENY">("ALL");

  async function refresh() {
    setLoading(true);
    const res = await fetchAuditLog(200);
    if (res.ok && res.logs) setLogs(res.logs);
    setLoading(false);
  }
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetchAuditLog(200);
      if (cancelled) return;
      if (res.ok && res.logs) setLogs(res.logs);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const filtered = filter === "ALL" ? logs : logs.filter((l) => l.verdict === filter);

  const counts = {
    total: logs.length,
    allow: logs.filter((l) => l.verdict === "ALLOW").length,
    deny: logs.filter((l) => l.verdict === "DENY").length,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Shield className="h-4 w-4 text-sky-400" /> Audit Log
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Every authentication attempt and every access decision — allowed or denied — is recorded here.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={refresh} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          <span className="ml-1">Refresh</span>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Total events" value={counts.total} tone="muted" />
        <StatCard label="Allowed" value={counts.allow} tone="emerald" icon={<CheckCircle2 className="h-3.5 w-3.5" />} />
        <StatCard label="Denied" value={counts.deny} tone="red" icon={<XCircle className="h-3.5 w-3.5" />} />
      </div>

      {/* Filter */}
      <div className="flex gap-1 border-b border-border/60">
        {(["ALL", "ALLOW", "DENY"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors border-b-2 ${
              filter === f
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border/60 overflow-hidden">
        <ScrollArea className="h-[480px]">
          <Table>
            <TableHeader className="bg-muted/30 sticky top-0">
              <TableRow className="border-border/60 hover:bg-transparent">
                <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground">Timestamp</TableHead>
                <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground">User</TableHead>
                <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground">Role</TableHead>
                <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground">Action</TableHead>
                <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground">Resource</TableHead>
                <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground">Verdict</TableHead>
                <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground">Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-10">
                    {loading ? "Loading…" : "No events match this filter."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((l) => (
                  <TableRow key={l.id} className="border-border/40 hover:bg-muted/20">
                    <TableCell className="font-mono text-xs whitespace-nowrap">{fmtTime(l.timestamp)}</TableCell>
                    <TableCell className="font-mono text-xs">{l.username}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={l.role ? ROLE_COLORS[l.role] : "bg-muted text-muted-foreground border-border"}>
                        {l.role ?? "UNKNOWN"}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-amber-400">{l.action}</TableCell>
                    <TableCell className="font-mono text-xs">{l.resource}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={VERDICT_STYLES[l.verdict]}>{l.verdict}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-md">
                      <span className="line-clamp-2 font-mono">{l.reason}</span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </div>
    </div>
  );
}

function StatCard({ label, value, tone, icon }: { label: string; value: number; tone: "muted" | "emerald" | "red"; icon?: React.ReactNode }) {
  const cls = tone === "emerald" ? "text-emerald-400" : tone === "red" ? "text-red-400" : "text-muted-foreground";
  return (
    <div className="rounded-lg border border-border/60 bg-card/40 p-3">
      <div className={`text-xs font-mono uppercase tracking-wider flex items-center gap-1 ${cls}`}>
        {icon}{label}
      </div>
      <div className={`text-2xl font-bold font-mono-num mt-1 ${cls}`}>{value}</div>
    </div>
  );
}
