"use server";

import { requestPasswordReset } from "@/server/services/password-reset-service";

export interface ForgotState {
  error?: "required" | "unavailable";
  detail?: string;
  done?: boolean;
}

export async function forgotPasswordAction(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "required" };
  try {
    await requestPasswordReset(email);
  } catch (e) {
    // While the endpoint/SMTP are stubbed this surfaces the reason in dev; once wired, unknown emails resolve
    // silently and only a real outage lands here.
    return { error: "unavailable", detail: process.env.NODE_ENV === "development" ? (e instanceof Error ? e.message : String(e)) : undefined };
  }
  return { done: true };
}
