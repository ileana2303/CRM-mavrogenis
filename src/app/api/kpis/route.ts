import { NextResponse } from "next/server";
import { requireApiSession, upstream } from "@/server/api/handler";
import { defaultPeriod, kpisFor } from "@/server/services/kpi-service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const url = new URL(req.url);
  const def = defaultPeriod();
  const period = {
    year: Number(url.searchParams.get("year")) || def.year,
    month: (() => {
      const m = url.searchParams.get("month");
      return m === null || m === "" ? def.month : Number(m) || 0;
    })(),
  };
  const userId = url.searchParams.get("userId") ?? auth.session.userId;
  try {
    const kpis = await kpisFor(userId, period);
    return NextResponse.json({ kpis, period, userId });
  } catch (e) {
    return upstream(e);
  }
}