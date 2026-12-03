import Link from "next/link";
import { PublicShell } from "@/components/app-shell";
import { Notice } from "@/components/ui";
import { el } from "@/lib/i18n/el";
import { isResetTokenValid } from "@/server/services/password-reset-service";
import { ResetForm } from "./reset-form";

export const metadata = { title: "Ορισμός νέου κωδικού" };

/**
 * Landing page for the email link. `cid` is the reset token. No token, or one SoftOne rejects
 * (`challengeResetToken`), shows the broken-link screen; only a valid token reveals the form.
 */
export default async function ResetPage({ searchParams }: { searchParams: Promise<{ cid?: string }> }) {
  const { cid } = await searchParams;
  const valid = cid ? await isResetTokenValid(cid) : false;
  return <PublicShell>{valid && cid ? <ResetForm cid={cid} /> : <InvalidLink />}</PublicShell>;
}

function InvalidLink() {
  return (
    <div className="card w-full max-w-sm p-6 flex flex-col gap-4">
      <h1 className="text-xl font-bold text-brand-800">{el.reset.title}</h1>
      <Notice tone="red">{el.reset.invalid}</Notice>
      <Link href="/forgot" className="btn-primary w-full text-center">
        {el.reset.requestNew}
      </Link>
      <Link href="/login" className="text-sm text-brand-700 text-center hover:underline">
        {el.reset.backToLogin}
      </Link>
    </div>
  );
}
