import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { hasDocsAccess } from "@/server/auth/docs-access";
import { DOCS, fileName } from "../../docs-list";

export const dynamic = "force-dynamic";

/** Links between the documents (`[x](../BACKEND-CALLS.md)`, `[x](api/softone.openapi.yaml)`) → their tab in /api/docs. */
const TAB_BY_FILE = new Map<string, string>(DOCS.map((d) => [fileName(d), d.tab]));
function relink(text: string) {
  return text.replace(/\]\(([^)\s]+)\)/g, (whole, target: string) => {
    if (/^[a-z]+:|^\/|^#/i.test(target)) return whole; // absolute URL, app path or anchor: as it is
    if (target === "api/" || target === "api") return "](/api/docs?tab=backend)";
    const base = target.split("#")[0].split("/").pop() ?? "";
    const tab = TAB_BY_FILE.get(base);
    return tab ? `](/api/docs?tab=${tab})` : whole;
  });
}

/** One of the listed documents, only with the docs PIN cookie. Never cached (the service worker skips /api/). */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  if (!(await hasDocsAccess())) return NextResponse.json({ error: "locked" }, { status: 401 });
  const { name } = await params;
  const doc = DOCS.find((d) => fileName(d) === name);
  if (!doc) return NextResponse.json({ error: "not found" }, { status: 404 });
  const text = await readFile(path.join(process.cwd(), doc.file), "utf8");
  return new NextResponse(relink(text), {
    headers: {
      "Content-Type": `${doc.kind === "md" ? "text/markdown" : "application/yaml"}; charset=utf-8`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
