import { NextResponse } from "next/server";
import { requireApiSession, upstream, routeParams } from "@/server/api/handler";
import { customerTimelineEnvelope } from "@/server/services/customer-service";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id } = await routeParams(ctx.params);
  try {
    return NextResponse.json(await customerTimelineEnvelope(id));
  } catch (e) {
    return upstream(e);
  }
}