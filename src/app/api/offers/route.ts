import { requireApiSession } from "@/server/api/handler";
import { calculateOffer, createProjectOffer } from "@/server/api/mutations/projects";

export const dynamic = "force-dynamic";

/** Create or calculate an offer when there is no project (or projectId in body). */
export async function POST(req: Request) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const body = await req.json();
  if (body.calculate) return calculateOffer(auth.session, body);
  return createProjectOffer(auth.session, body);
}