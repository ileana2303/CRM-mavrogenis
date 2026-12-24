import { NextResponse } from "next/server";
import { requireApiSession, routeParams, upstream } from "@/server/api/handler";
import { checkIn } from "@/server/api/mutations/customers";
import { pendingArrivalsEnvelope } from "@/server/services/checkin-service";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id } = await routeParams(ctx.params);
  try {
    return NextResponse.json(await pendingArrivalsEnvelope(id, auth.session));
  } catch (e) {
    return NextResponse.json({ success: false, data: [], error: e instanceof Error ? e.message : String(e) });
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id } = await routeParams(ctx.params);
  const body = await req.json();
  return checkIn(auth.session, id, body);
}