import { requireApiSession } from "@/server/api/handler";
import { saveDoctor } from "@/server/api/mutations/customers";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const body = await req.json();
  return saveDoctor(auth.session, body);
}