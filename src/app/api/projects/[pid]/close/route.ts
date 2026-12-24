import { requireApiSession, routeParams } from "@/server/api/handler";
import { closeProjectAction } from "@/server/api/mutations/projects";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ pid: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { pid } = await routeParams(ctx.params);
  const body = await req.json();
  return closeProjectAction(auth.session, { ...body, projectId: pid });
}