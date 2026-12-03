/**
 * The password-reset email: subject, HTML and plain-text body. Pure — no sending here; once SMTP is wired,
 * password-reset-service › sendResetEmail sends what this returns (not used yet). Email HTML = tables + inline styles,
 * because email clients (Outlook, Gmail) ignore most CSS.
 */

const COPY = {
  subject: "Επαναφορά κωδικού — CRM Πωλητών",
  preheader: "Ορίστε νέο κωδικό για τον λογαριασμό σας στο CRM Πωλητών.",
  title: "Επαναφορά κωδικού",
  intro: "Λάβαμε αίτημα για επαναφορά του κωδικού σας στο CRM Πωλητών.",
  pressButton: "Πατήστε το κουμπί για να ορίσετε νέο κωδικό.",
  openLink: "Ανοίξτε τον παρακάτω σύνδεσμο για να ορίσετε νέο κωδικό:", // plain-text version: no button there
  button: "Ορισμός νέου κωδικού",
  fallback: "Αν το κουμπί δεν λειτουργεί, αντιγράψτε αυτόν τον σύνδεσμο στον browser σας:",
  validity: "Ο σύνδεσμος μπορεί να χρησιμοποιηθεί μόνο μία φορά.",
  ignore: "Αν δεν ζητήσατε εσείς την επαναφορά, αγνοήστε αυτό το email — ο κωδικός σας δεν αλλάζει.",
  footer: "Mavrogenis · CRM Πωλητών. Αυτό είναι αυτόματο μήνυμα, μην απαντήσετε.",
};

const C = { bg: "#eef3f9", card: "#ffffff", text: "#15223b", muted: "#5b6b85", line: "#dfe6ef", brand: "#0b5fa5" };
const FONT = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export type ResetEmail = { subject: string; html: string; text: string };

/** `link` = the full /reset?cid=… URL; `assetBase` = absolute app URL the logo is loaded from. */
export function buildResetEmail({ link, assetBase }: { link: string; assetBase: string }): ResetEmail {
  const href = escapeHtml(link);
  const logo = escapeHtml(`${assetBase}/mavrogenis_logo_tagline_horizontal.png`);
  const p = (text: string, extra = "") =>
    `<p style="margin:0 0 16px;font:15px/1.6 ${FONT};color:${C.text};${extra}">${text}</p>`;

  const html = `<!DOCTYPE html>
<html lang="el">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${COPY.subject}</title></head>
<body style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;">${COPY.preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${C.card};border:1px solid ${C.line};border-radius:16px;">
      <tr><td style="padding:28px 32px 8px;">
        <img src="${logo}" width="200" alt="Mavrogenis" style="display:block;border:0;width:200px;height:auto;">
      </td></tr>
      <tr><td style="padding:16px 32px 8px;">
        <h1 style="margin:0 0 16px;font:bold 22px/1.3 ${FONT};color:${C.text};">${COPY.title}</h1>
        ${p(`${COPY.intro} ${COPY.pressButton}`)}
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr>
          <td style="border-radius:12px;background:${C.brand};">
            <a href="${href}" style="display:inline-block;padding:14px 28px;font:bold 15px ${FONT};color:#ffffff;text-decoration:none;border-radius:12px;">${COPY.button}</a>
          </td>
        </tr></table>
        ${p(COPY.fallback, `font-size:13px;color:${C.muted};margin-bottom:6px;`)}
        ${p(`<a href="${href}" style="color:${C.brand};word-break:break-all;">${href}</a>`, "font-size:13px;")}
        ${p(COPY.validity, `font-size:13px;color:${C.muted};`)}
        ${p(COPY.ignore, `font-size:13px;color:${C.muted};`)}
      </td></tr>
      <tr><td style="padding:16px 32px 24px;border-top:1px solid ${C.line};font:12px/1.5 ${FONT};color:${C.muted};">${COPY.footer}</td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [COPY.title, "", `${COPY.intro} ${COPY.openLink}`, "", link,"", COPY.validity, COPY.ignore, "", "—", COPY.footer].join("\n");
  return { subject: COPY.subject, html, text };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
