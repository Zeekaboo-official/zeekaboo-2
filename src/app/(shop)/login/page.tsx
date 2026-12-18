// Log in (not in search results)
import type { Metadata } from "next";
import { Suspense } from "react";
import { privateMetadata } from "@/lib/seo";
import { AuthShell } from "@/components/shop/account/AuthShell";
import { LoginForm } from "@/components/shop/account/LoginForm";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("Log in"); }

export default function Page() {
  return (
    <AuthShell eyebrow="Welcome back" title="Log in" lead="Log in to check out faster, use your saved addresses and follow your orders.">
      <Suspense><LoginForm /></Suspense>
    </AuthShell>
  );
}
