import { NextResponse } from "next/server";
import { requireApiSession, upstream, routeParams } from "@/server/api/handler";
import { listProjectSummaries } from "@/server/services/project-service";
import type { ProjectSort } from "@/server/domain/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id } = await routeParams(ctx.params);
  const sort = (new URL(req.url).searchParams.get("sort") ?? undefined) as ProjectSort | undefined;
  try {
    return NextResponse.json(await listProjectSummaries(id, sort));
  } catch (e) {
    return upstream(e);
  }
}