// My account (not in search results)
import type { Metadata } from "next";
import { Suspense } from "react";
import { privateMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/primitives";
import { AccountView } from "@/components/shop/account/AccountView";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("My account"); }

export default function AccountPage() {
  return (
    <div className="container-page py-8 md:py-12">
      <Breadcrumbs items={[["Home", "/"], ["My account"]]} />
      <h1 className="mt-4 mb-8 text-[34px] leading-tight md:mb-10 md:text-[40px]">My account</h1>
      <Suspense><AccountView /></Suspense>
    </div>
  );
}
