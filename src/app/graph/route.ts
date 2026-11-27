import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { isLocalhostRequest } from "@/lib/local-only";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let htmlPromise: Promise<string> | undefined;

function graphHtml() {
  htmlPromise ??= readFile(
    path.join(process.cwd(), "src", "app", "graph", "rbac-3d.html"),
    "utf8",
  );
  return htmlPromise;
}

export async function GET(request: Request) {
  if (!isLocalhostRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "The policy graph is available only from localhost." },
      { status: 403 },
    );
  }

  return new NextResponse(await graphHtml(), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
