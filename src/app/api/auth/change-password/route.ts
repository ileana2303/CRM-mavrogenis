import { requireApiSession } from "@/server/api/handler";
import { changePasswordAction } from "@/server/api/mutations/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireApiSession();
  if (auth instanceof Response) return auth;
  return changePasswordAction(auth.session, await req.json());
}