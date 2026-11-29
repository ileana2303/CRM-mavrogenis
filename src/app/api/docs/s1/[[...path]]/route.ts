import { NextResponse } from "next/server";
import { getSession } from "@/server/auth/session";
import { logHttpOutbound } from "@/server/lib/http-debug";

export const dynamic = "force-dynamic";

/** what Swagger puts in an example body when nobody typed a clientID */
const PLACEHOLDER_CID = new Set(["", "…", "string"]);

/**
 * «Try it out» on /api/docs → SoftOne. The browser cannot call SoftOne itself (other origin, windows-1253 answers),
 * so the docs page posts here and this forwards to S1_URL – never to a host the caller chooses:
 *   /api/docs/s1                    → POST S1_URL                  (standard services: getData, setData, calculate…)
 *   /api/docs/s1/JS/<script>/<fn>   → POST S1_URL/JS/<script>/<fn> (JS endpoints)
 * Logged-in CRM users only. A body without its own clientID gets the user's session clientID, as the app does.
 */
export async function POST(req: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const sub = ((await params).path ?? []).join("/");
  if (sub && !/^JS\/[\w.]+\/\w+$/.test(sub)) {
    return NextResponse.json({ error: "Μόνο /s1services ή /s1services/JS/<script>/<fn>." }, { status: 400 });
  }
  const base = process.env.S1_URL;
  if (!base) return NextResponse.json({ error: "S1_URL is not configured" }, { status: 503 });

  let body = await req.text();
  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = JSON.parse(body);
  } catch {
    /* not JSON: forwarded as typed, SoftOne answers */
  }
  if (parsed && typeof parsed === "object" && parsed.service !== "login" && PLACEHOLDER_CID.has(String(parsed.clientID ?? ""))) {
    if (!session.s1ClientId) return NextResponse.json({ error: "Η σύνδεσή σας δεν έχει SoftOne clientID – συνδεθείτε ξανά." }, { status: 401 });
    parsed.clientID = session.s1ClientId;
    body = JSON.stringify(parsed);
  }

  const url = sub ? `${base}/${sub}` : base;
  const t0 = performance.now();
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
  } catch (e) {
    return NextResponse.json({ error: `SoftOne δεν απάντησε: ${e instanceof Error ? e.message : String(e)}` }, { status: 502 });
  }
  // same decoding as S1Client: by the declared charset (windows-1253), handed on as UTF-8
  const charset = /charset=([\w-]+)/i.exec(res.headers.get("content-type") ?? "")?.[1] ?? "utf-8";
  const text = new TextDecoder(charset).decode(await res.arrayBuffer());
  const ms = performance.now() - t0;
  logHttpOutbound(`docs try-it ${sub || "service"}`, url, parsed ?? body.slice(0, 500), { status: res.status, bodyText: text }, ms);
  return new NextResponse(text, {
    status: res.status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-SoftOne-Ms": String(Math.round(ms)) },
  });
}
