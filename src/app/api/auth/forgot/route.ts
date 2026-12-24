import { forgotPassword } from "@/server/api/mutations/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return forgotPassword(await req.json());
}