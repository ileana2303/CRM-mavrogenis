import { requireApiSession, routeParams } from "@/server/api/handler";
import { deleteProjectAction } from "@/server/api/mutations/projects";

export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string; pid: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id, pid } = await routeParams(ctx.params);
  return deleteProjectAction({ doctorId: id, projectId: pid });
}