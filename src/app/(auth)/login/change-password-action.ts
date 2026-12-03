"use server";

import { redirect } from "next/navigation";
import { changePassword } from "@/server/services/password-service";
import { clearSessionCookie, getSession, setSessionCookie } from "@/server/auth/session";

export interface ChangePasswordState {
  error?: "required" | "mismatch" | "same" | "refused";
  detail?: string;
  done?: boolean;
}

/** Changes the SoftOne password and logs in again in the background with the new one (new session cookie). */
export async function changePasswordAction(_prev: ChangePasswordState, formData: FormData): Promise<ChangePasswordState> {
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (!current || !next || !confirm) return { error: "required" };
  if (next !== confirm) return { error: "mismatch" };
  if (next === current) return { error: "same" };

  const session = await getSession();
  if (!session) redirect("/login?expired=1");

  const result = await changePassword(session, current, next);
  if (result.ok) {
    await setSessionCookie(result.session);
    return { done: true };
  }
  if (result.reason === "refused") return { error: "refused", detail: result.detail };
  // The password did change, but the background login failed: the old clientID may be dead, so start clean.
  await clearSessionCookie();
  redirect("/login?changed=1");
}
