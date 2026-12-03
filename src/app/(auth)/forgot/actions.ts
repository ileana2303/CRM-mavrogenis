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
    // Unknown emails resolve silently and the email goes out after the response, so only a SoftOne outage lands
    // here (the reason is shown in dev only).
    return { error: "unavailable", detail: process.env.NODE_ENV === "development" ? (e instanceof Error ? e.message : String(e)) : undefined };
  }
  return { done: true };
}
