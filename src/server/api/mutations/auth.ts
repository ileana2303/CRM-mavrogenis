import { el } from "@/lib/i18n/el";
import { jsonOk, jsonErr } from "@/server/api/handler";
import { authenticate } from "@/server/services/auth-service";
import { changePassword } from "@/server/services/password-service";
import { requestPasswordReset, resetPassword, isResetTokenValid } from "@/server/services/password-reset-service";
import { clearSessionCookie, homeFor, setSessionCookie } from "@/server/auth/session";
import type { Session } from "@/server/auth/jwt";

export async function login(body: { username?: string; password?: string; next?: string }) {
  const result = await authenticate(String(body.username ?? ""), String(body.password ?? ""));
  if (!result.ok) {
    return jsonErr(result.reason, 422);
  }
  await setSessionCookie(result.session);
  const next = String(body.next ?? "");
  const redirect = next && next.startsWith("/") && !next.startsWith("//") ? next : homeFor(result.session.role);
  return jsonOk(undefined, { redirect });
}

export async function logout() {
  await clearSessionCookie();
  return jsonOk(undefined, { redirect: "/login" });
}

export async function changePasswordAction(session: Session, body: { current?: string; next?: string }) {
  const r = await changePassword(session, String(body.current ?? ""), String(body.next ?? ""));
  if (!r.ok) return jsonErr(r.detail ?? r.reason, 422);
  return jsonOk(undefined, { redirect: homeFor(session.role), message: el.password.done });
}

export async function forgotPassword(body: { email?: string }) {
  await requestPasswordReset(String(body.email ?? "").trim());
  return jsonOk(undefined, { message: el.forgot.done });
}

export async function resetPasswordAction(body: { clientID?: string; password?: string }) {
  const clientID = String(body.clientID ?? "");
  if (!(await isResetTokenValid(clientID))) return jsonErr("invalid", 422);
  await resetPassword(clientID, String(body.password ?? ""));
  return jsonOk(undefined, { redirect: "/login?changed=1" });
}