import { after } from "next/server";
import { s1 } from "../data/softone/provider";
import { S1Error } from "../data/softone/client";
import { buildResetEmail } from "../email/reset-email";
import { graphConfig, sendMail } from "../email/graph-mail";

/**
 * Forgot-password flow.
 *   1. `mintResetClientId` — SoftOne `api.crm/getResetToken` (email → a server-minted reset token; the key never
 *      leaves SoftOne).
 *   2. `sendResetEmail`    — emails the reset link through Microsoft 365 (Graph), after the response is sent.
 * The token is minted server-side; the app only ever consumes it (see HANDOFF.md).
 */

/** Where the email link lands; the reset token rides in the query string. */
const RESET_PATH = "/reset";

/**
 * SEAM 1 — email → reset token, or null when the email is unknown. Anti-enumeration: any SoftOne-level refusal
 * (unknown email answers `success:false`) returns null so the caller stays silent; only a transport outage throws.
 */
async function mintResetClientId(email: string): Promise<string | null> {
  try {
    const res = await s1.getResetToken(email);
    return res.clientID ?? null;
  } catch (e) {
    if (e instanceof S1Error) return null; // unknown email / error → never reveal which emails exist
    throw e; // SoftOne unreachable → surfaces to the user as «δεν είναι διαθέσιμη»
  }
}

/**
 * SEAM 2 — send the reset email. Never throws: it runs after the response, so a failure is only logged (without
 * the link — it carries a live reset token). Local dev without the MS_* settings logs the link instead, so the
 * flow stays testable; production never does. Production also refuses to send when APP_BASE_URL is not https.
 */
async function sendResetEmail(email: string, link: string, base: string): Promise<void> {
  const cfg = graphConfig();
  if (!cfg) {
    if (process.env.NODE_ENV !== "production") console.log(`[password-reset] DEV (no MS_* settings) — link for ${email}: ${link}`);
    else console.error("[password-reset] mail not configured (MS_TENANT_ID / MS_CLIENT_ID / MS_CLIENT_SECRET / MAIL_FROM)");
    return;
  }
  if (process.env.NODE_ENV === "production" && !base.startsWith("https://")) {
    // without it the button and the logo in the email are broken — better no email than a useless one
    console.error(`[password-reset] APP_BASE_URL must start with https:// (got "${base}") — email not sent`);
    return;
  }
  try {
    const { subject, html } = buildResetEmail({ link, assetBase: base });
    await sendMail(cfg, { to: email, subject, html });
  } catch (e) {
    console.error(`[password-reset] sending to ${email} failed:`, e instanceof Error ? e.message : e);
  }
}

/**
 * Step 1–2: look the email up and, if it matches an account, email a reset link. Quiet about unknown emails
 * (anti-enumeration): the caller shows the same message either way, and the mail goes out after the response
 * (`after`) so known and unknown emails also answer in the same time.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const clientID = await mintResetClientId(email);
  if (!clientID) return; // unknown email → say nothing
  const base = process.env.APP_BASE_URL ?? "";
  const link = `${base}${RESET_PATH}?cid=${encodeURIComponent(clientID)}`;
  after(() => sendResetEmail(email, link, base));
}

/**
 * Step 3 (on landing at `/reset`): is this reset token still valid? Sends only the token to `challengeResetToken`.
 * SoftOne answers success true/false; a false (or any SoftOne-level refusal) means invalid/expired → `false`.
 * Only a transport outage propagates, so a genuine outage is not misreported as a broken link.
 */
export async function isResetTokenValid(clientID: string): Promise<boolean> {
  try {
    const res = await s1.challengeResetToken(clientID);
    return res.success === true;
  } catch (e) {
    if (e instanceof S1Error) return false; // success:false → token invalid or expired
    throw e;
  }
}

/** Step 4: set the new password with the clientID from the email link — no current password. */
export async function resetPassword(clientID: string, newPassword: string): Promise<void> {
  await s1.resetPassword(clientID, newPassword);
}
