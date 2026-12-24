import { requireApiSession, routeParams } from "@/server/api/handler";
import { markOfferSentAction } from "@/server/api/mutations/projects";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id } = await routeParams(ctx.params);
  return markOfferSentAction(auth.session, id);
}