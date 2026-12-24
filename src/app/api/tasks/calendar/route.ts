import { NextResponse } from "next/server";
import { requireApiSession, upstream } from "@/server/api/handler";
import { calendarItemsEnvelope } from "@/server/services/task-service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const url = new URL(req.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const prsns = url.searchParams.getAll("prsn").filter(Boolean);
  const userIds = prsns.length ? prsns : [auth.session.s1Prsn ?? auth.session.userId];
  try {
    return NextResponse.json(await calendarItemsEnvelope(userIds, from, to));
  } catch (e) {
    return upstream(e);
  }
}