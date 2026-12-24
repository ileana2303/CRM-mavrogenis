import { NextResponse } from "next/server";
import { requireApiSession, upstream } from "@/server/api/handler";
import { listCheckIns } from "@/server/services/checkin-service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const url = new URL(req.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const userId = url.searchParams.get("userId") ?? undefined;
  try {
    const checkIns = await listCheckIns({ from, to }, userId);
    return NextResponse.json({ checkIns });
  } catch (e) {
    return upstream(e);
  }
}