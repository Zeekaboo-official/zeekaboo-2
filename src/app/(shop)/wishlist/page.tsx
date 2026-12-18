// The visitor's wishlist (kept in the browser, or with the customer's account when logged in). Not in search results.
import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/primitives";
import { WishlistView } from "@/components/shop/lists/WishlistView";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("My wishlist"); }

export default function WishlistPage() {
  return (
    <div className="container-page py-8 md:py-12">
      <Breadcrumbs items={[["Home", "/"], ["Wishlist"]]} />
      <h1 className="mt-4 text-[34px] leading-tight md:text-[40px]">Wishlist</h1>
      <p className="mt-2 mb-8 text-[15px] text-ink-3">Toys you have saved for later.</p>
      <WishlistView />
    </div>
  );
}
