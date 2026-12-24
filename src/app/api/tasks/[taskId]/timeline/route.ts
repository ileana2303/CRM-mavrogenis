import { NextResponse } from "next/server";
import { requireApiSession, upstream, routeParams } from "@/server/api/handler";
import { taskTimelineEnvelope } from "@/server/services/task-service";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ taskId: string }> }) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const { taskId } = await routeParams(ctx.params);
  const doctorId = new URL(req.url).searchParams.get("doctorId") ?? "";
  if (!doctorId) return NextResponse.json({ error: "doctorId required" }, { status: 400 });
  try {
    return NextResponse.json(await taskTimelineEnvelope(taskId));
  } catch (e) {
    return upstream(e);
  }
}