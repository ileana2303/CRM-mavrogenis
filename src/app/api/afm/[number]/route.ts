import { NextResponse } from "next/server";
import { requireApiSession, routeParams } from "@/server/api/handler";
import { lookupAfmForUser } from "@/server/api/afm-lookup";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ number: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { number } = await routeParams(ctx.params);
  const result = await lookupAfmForUser(auth.session, decodeURIComponent(number));
  if (!result.ok) return NextResponse.json(result, { status: 422 });
  return NextResponse.json(result);
}