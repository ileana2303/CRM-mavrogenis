import { requireApiSession, routeParams } from "@/server/api/handler";
import { requestOfferForProject } from "@/server/api/mutations/projects";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, ctx: { params: Promise<{ pid: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { pid } = await routeParams(ctx.params);
  return requestOfferForProject(auth.session, pid);
}