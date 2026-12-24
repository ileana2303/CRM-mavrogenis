import { el } from "@/lib/i18n/el";

export function loginErrorMessage(code: string | undefined): string {
  if (code === "invalid") return el.login.error;
  if (code === "no_role") return el.login.noRole;
  if (code === "unavailable") return el.login.unavailable;
  return code ?? el.app.error;
}

export function forgotErrorMessage(code: string | undefined): string {
  if (code === "required") return el.forgot.required;
  if (code === "unavailable") return el.forgot.unavailable;
  return code ?? el.app.error;
}

export function passwordFieldErrorMessage(code: string | undefined, dict: typeof el.password | typeof el.reset): string {
  if (code && code in dict) return String(dict[code as keyof typeof dict]);
  return code ?? el.app.error;
}