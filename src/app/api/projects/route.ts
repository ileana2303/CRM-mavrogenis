import { requireApiSession } from "@/server/api/handler";
import { createLegacyProject, createS1Project } from "@/server/api/mutations/projects";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  const body = await req.json();
  if (body.mode === "s1") return createS1Project(auth.session, body);
  return createLegacyProject(auth.session, body);
}