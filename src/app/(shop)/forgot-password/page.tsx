// Forgot your password? (not in search results)
import type { Metadata } from "next";
import { Suspense } from "react";
import { privateMetadata } from "@/lib/seo";
import { AuthShell } from "@/components/shop/account/AuthShell";
import { ForgotForm } from "@/components/shop/account/PasswordForms";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("Forgot your password?"); }

export default function Page() {
  return (
    <AuthShell eyebrow="Account help" title="Forgot your password?" lead="Enter your account email and we'll send you a link to choose a new password.">
      <Suspense><ForgotForm /></Suspense>
    </AuthShell>
  );
}
