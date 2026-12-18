// Create an account (not in search results)
import type { Metadata } from "next";
import { Suspense } from "react";
import { privateMetadata } from "@/lib/seo";
import { AuthShell } from "@/components/shop/account/AuthShell";
import { RegisterForm } from "@/components/shop/account/RegisterForm";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("Create an account"); }

export default function Page() {
  return (
    <AuthShell eyebrow="Join Zeekaboo" title="Create an account" lead="Save your addresses, check out faster and follow all your orders.">
      <Suspense><RegisterForm /></Suspense>
    </AuthShell>
  );
}
