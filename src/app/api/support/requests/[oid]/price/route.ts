import { requireApiSession, routeParams } from "@/server/api/handler";
import { priceSupportOffer } from "@/server/api/mutations/projects";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ oid: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { oid } = await routeParams(ctx.params);
  const body = await req.json();
  return priceSupportOffer(auth.session, { ...body, offerId: oid });
}