import { NextResponse } from "next/server";
import { requireApiSession, upstream } from "@/server/api/handler";
import { myDayEnvelope } from "@/server/services/task-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  try {
    return NextResponse.json(await myDayEnvelope(auth.session));
  } catch (e) {
    return upstream(e);
  }
}