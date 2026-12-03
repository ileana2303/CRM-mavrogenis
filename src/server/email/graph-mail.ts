/**
 * Sends email through Microsoft 365 (Microsoft Graph `sendMail`) as the mailbox in MAIL_FROM.
 * Auth = an Entra ID app registration with the *application* permission Mail.Send (client-credentials flow), so no
 * user password and no SMTP basic auth, which Microsoft is switching off. Env: MS_TENANT_ID, MS_CLIENT_ID,
 * MS_CLIENT_SECRET, MAIL_FROM.
 */

type GraphConfig = { tenant: string; clientId: string; secret: string; from: string };

export type MailMessage = { to: string; subject: string; html: string };

/** The Graph settings, or null when any is missing (e.g. local dev). */
export function graphConfig(): GraphConfig | null {
  const { MS_TENANT_ID: tenant, MS_CLIENT_ID: clientId, MS_CLIENT_SECRET: secret, MAIL_FROM: from } = process.env;
  return tenant && clientId && secret && from ? { tenant, clientId, secret, from } : null;
}

export async function sendMail(cfg: GraphConfig, msg: MailMessage): Promise<void> {
  const token = await accessToken(cfg);
  const res = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(cfg.from)}/sendMail`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      message: {
        subject: msg.subject,
        body: { contentType: "HTML", content: msg.html },
        toRecipients: [{ emailAddress: { address: msg.to } }],
      },
      saveToSentItems: false,
    }),
  });
  if (!res.ok) throw new Error(`Graph sendMail ${res.status}: ${await res.text()}`); // 202 = accepted
}

let cached: { token: string; expiresAt: number } | null = null;

/** App-only token for Graph, reused until a minute before it expires (tokens live ~1 h). */
async function accessToken(cfg: GraphConfig): Promise<string> {
  if (cached && Date.now() < cached.expiresAt) return cached.token;
  const res = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(cfg.tenant)}/oauth2/v2.0/token`, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: cfg.clientId,
      client_secret: cfg.secret,
      scope: "https://graph.microsoft.com/.default",
    }),
  });
  if (!res.ok) throw new Error(`Graph token ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: json.access_token, expiresAt: Date.now() + (json.expires_in - 60) * 1000 };
  return cached.token;
}
