import { NextResponse } from "next/server";
import { requireApiSession, routeParams, upstream } from "@/server/api/handler";
import { saveVisit } from "@/server/api/mutations/customers";
import { listVisits } from "@/server/services/visit-service";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id } = await routeParams(ctx.params);
  try {
    const visits = await listVisits(id);
    return NextResponse.json({ visits });
  } catch (e) {
    return upstream(e);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id } = await routeParams(ctx.params);
  const body = await req.json();
  return saveVisit(auth.session, { ...body, doctorId: id });
}