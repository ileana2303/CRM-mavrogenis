import { requireApiSession } from "@/server/api/handler";
import { createProjectCompanyAction } from "@/server/api/mutations/projects";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const body = await req.json();
  return createProjectCompanyAction(String(body.name ?? ""));
}