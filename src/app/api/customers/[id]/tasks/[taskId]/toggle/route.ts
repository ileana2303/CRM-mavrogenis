import { requireApiSession, routeParams } from "@/server/api/handler";
import { toggleTask } from "@/server/api/mutations/customers";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string; taskId: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id, taskId } = await routeParams(ctx.params);
  const body = await req.json();
  return toggleTask({ ...body, doctorId: id, id: taskId });
}