import { NextResponse } from "next/server";
import { requireApiSession, upstream, routeParams } from "@/server/api/handler";
import { getDoctorEnvelope } from "@/server/services/customer-service";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id } = await routeParams(ctx.params);
  try {
    const res = await getDoctorEnvelope(id);
    if (!res.data?.[0]) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json(res);
  } catch (e) {
    return upstream(e);
  }
}