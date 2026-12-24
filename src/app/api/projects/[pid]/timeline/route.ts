import { NextResponse } from "next/server";
import { requireApiSession, upstream, routeParams } from "@/server/api/handler";
import { projectTimelineEnvelope } from "@/server/services/project-service";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ pid: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { pid } = await routeParams(ctx.params);
  try {
    return NextResponse.json(await projectTimelineEnvelope(pid));
  } catch (e) {
    return upstream(e);
  }
}