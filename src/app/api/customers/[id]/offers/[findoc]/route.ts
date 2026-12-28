import { requireApiSession, routeParams } from "@/server/api/handler";
import { deleteOfferAction, updateOfferAction } from "@/server/api/mutations/offers";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string; findoc: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id, findoc } = await routeParams(ctx.params);
  const body = await req.json();
  return updateOfferAction(auth.session, findoc, id, body);
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string; findoc: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id, findoc } = await routeParams(ctx.params);
  return deleteOfferAction(id, findoc);
}