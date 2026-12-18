// Choose a new password (not in search results)
import type { Metadata } from "next";
import { Suspense } from "react";
import { privateMetadata } from "@/lib/seo";
import { AuthShell } from "@/components/shop/account/AuthShell";
import { ResetForm } from "@/components/shop/account/PasswordForms";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("Choose a new password"); }

export default function Page() {
  return (
    <AuthShell eyebrow="Account help" title="Choose a new password">
      <Suspense><ResetForm /></Suspense>
    </AuthShell>
  );
}
