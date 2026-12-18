// Compare up to 4 toys side by side (chosen with "Compare" on product pages; kept in this browser). Not in search results.
import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/primitives";
import { CompareView } from "@/components/shop/lists/CompareView";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("Compare toys"); }

export default function ComparePage() {
  return (
    <div className="container-page py-8 md:py-12">
      <Breadcrumbs items={[["Home", "/"], ["Compare"]]} />
      <h1 className="mt-4 text-[34px] leading-tight md:text-[40px]">Compare toys</h1>
      <p className="mt-2 mb-8 text-[15px] text-ink-3">Up to four toys side by side. Add toys with “Compare” on any product page.</p>
      <CompareView />
    </div>
  );
}
