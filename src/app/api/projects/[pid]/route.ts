import { NextResponse } from "next/server";
import { requireApiSession, routeParams, upstream } from "@/server/api/handler";
import { updateS1Project } from "@/server/api/mutations/projects";
import { getProjectDetailEnvelope } from "@/server/services/project-service";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ pid: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { pid } = await routeParams(ctx.params);
  try {
    const res = await getProjectDetailEnvelope(pid);
    if (!res.data || (typeof res.data === "object" && !Array.isArray(res.data) && Object.keys(res.data as object).length === 0)) {
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }
    return NextResponse.json(res);
  } catch (e) {
    return upstream(e);
  }
}

export async function PATCH(req: Request, ctx: { params: Promise<{ pid: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { pid } = await routeParams(ctx.params);
  const body = await req.json();
  return updateS1Project(auth.session, { ...body, projectId: pid });
}