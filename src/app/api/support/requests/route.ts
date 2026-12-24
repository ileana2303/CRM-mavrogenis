import { NextResponse } from "next/server";
import { requireApiSession, upstream } from "@/server/api/handler";
import { listOfferRequests } from "@/server/services/offer-service";
import { db } from "@/server/data";
import { doctorFullName } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  try {
    const requests = await listOfferRequests();
    const ids = [...new Set([...requests.pending, ...requests.answered].map((o) => o.doctorId))];
    const doctors = await db().doctors.findByIds(ids);
    const users = await db().users.list();
    const doctorNames = Object.fromEntries(doctors.map((d) => [d.id, doctorFullName(d)]));
    const userNames = Object.fromEntries(users.map((u) => [u.id, u.fullName]));
    return NextResponse.json({ requests, doctorNames, userNames });
  } catch (e) {
    return upstream(e);
  }
}