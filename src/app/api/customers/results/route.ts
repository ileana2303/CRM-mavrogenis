import { NextResponse } from "next/server";
import { requireApiSession, upstream } from "@/server/api/handler";
import { doctorFullName, searchDoctors } from "@/server/services/customer-service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const url = new URL(req.url);
  const sp = Object.fromEntries(url.searchParams.entries());
  const hasFilter = ["q", "firstName", "lastName", "afm", "mobile"].some((k) => (sp[k] ?? "").trim());
  if (!hasFilter) return NextResponse.json({ results: [] });
  try {
    const rows = await searchDoctors(sp as Parameters<typeof searchDoctors>[0]);
    return NextResponse.json({
      results: rows.map((d) => ({
        doctor: d,
        name: doctorFullName(d),
      })),
    });
  } catch (e) {
    return upstream(e);
  }
}