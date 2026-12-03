import { PublicShell } from "@/components/app-shell";
import { ForgotForm } from "./forgot-form";

export const metadata = { title: "Επαναφορά κωδικού" };

export default function ForgotPage() {
  return (
    <PublicShell>
      <ForgotForm />
    </PublicShell>
  );
}
