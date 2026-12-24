import { NextResponse } from "next/server";
import { requireApiSession, upstream, routeParams } from "@/server/api/handler";
import { listOffersForDoctor } from "@/server/services/offer-service";
import type { OfferSort } from "@/server/domain/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id } = await routeParams(ctx.params);
  const sort = (new URL(req.url).searchParams.get("sort") ?? undefined) as OfferSort | undefined;
  try {
    return NextResponse.json(await listOffersForDoctor(id, sort));
  } catch (e) {
    return upstream(e);
  }
}