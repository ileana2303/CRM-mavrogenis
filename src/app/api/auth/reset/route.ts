import { resetPasswordAction } from "@/server/api/mutations/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return resetPasswordAction(await req.json());
}