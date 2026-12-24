import { requireApiSession, routeParams } from "@/server/api/handler";
import { deleteTask, editTask } from "@/server/api/mutations/customers";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string; taskId: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id, taskId } = await routeParams(ctx.params);
  const body = await req.json();
  return editTask(auth.session, { ...body, doctorId: id, id: taskId });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string; taskId: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id, taskId } = await routeParams(ctx.params);
  return deleteTask(auth.session, { doctorId: id, id: taskId });
}