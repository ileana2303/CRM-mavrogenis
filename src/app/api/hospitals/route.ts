import { NextResponse } from "next/server";
import { requireApiSession, upstream } from "@/server/api/handler";
import { db } from "@/server/data";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const term = new URL(req.url).searchParams.get("term") ?? undefined;
  try {
    return NextResponse.json(await db().stats.listHospitalsEnvelope(term));
  } catch (e) {
    return upstream(e);
  }
}