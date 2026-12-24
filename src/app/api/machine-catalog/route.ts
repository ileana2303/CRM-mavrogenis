import { NextResponse } from "next/server";
import { requireApiSession, upstream } from "@/server/api/handler";
import { db } from "@/server/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  try {
    return NextResponse.json(await db().stats.machineCatalogEnvelope());
  } catch (e) {
    return upstream(e);
  }
}