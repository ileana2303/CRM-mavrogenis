import { requireApiSession, routeParams } from "@/server/api/handler";
import { departWithReport } from "@/server/api/mutations/customers";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { id } = await routeParams(ctx.params);
  const body = await req.json();
  return departWithReport(auth.session, { ...body, doctorId: id });
}