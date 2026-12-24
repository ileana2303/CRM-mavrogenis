import { logout } from "@/server/api/mutations/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  return logout();
}