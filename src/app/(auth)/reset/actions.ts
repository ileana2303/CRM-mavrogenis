"use server";

import { redirect } from "next/navigation";
import { resetPassword } from "@/server/services/password-reset-service";

export interface ResetState {
  error?: "invalid" | "required" | "mismatch" | "refused";
  detail?: string;
}

/**
 * Sets a new password from the email link. The `cid` is whatever the link carries (an opaque reset token);
 * this action never inspects it — it forwards it to `resetPassword`, so the token type can change server-side
 * without touching this page (see HANDOFF.md open item 14). On success the user lands on /login to sign in anew.
 */
export async function resetPasswordAction(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const clientID = String(formData.get("cid") ?? "").trim();
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (!clientID) return { error: "invalid" };
  if (!next || !confirm) return { error: "required" };
  if (next !== confirm) return { error: "mismatch" };

  try {
    await resetPassword(clientID, next);
  } catch (e) {
    return { error: "refused", detail: process.env.NODE_ENV === "development" ? (e instanceof Error ? e.message : String(e)) : undefined };
  }
  // The password changed; send the user to log in with it (reuses the «Ο κωδικός άλλαξε…» message).
  redirect("/login?changed=1");
}
