import { NextResponse } from "next/server";
import { requireApiSession, upstream } from "@/server/api/handler";
import { db } from "@/server/data";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ success: true, data: [], totalCount: 0 });
  try {
    return NextResponse.json(await db().stats.searchProductsEnvelope(q, 20));
  } catch (e) {
    return upstream(e);
  }
}