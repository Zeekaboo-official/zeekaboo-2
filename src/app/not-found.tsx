// "Page not found" (status 404, kept out of search results), inside the shop frame.
import type { Metadata } from "next";
import { ShopFrame } from "@/components/shop/layout/ShopFrame";
import { ButtonLink } from "@/components/ui/primitives";

export const metadata: Metadata = { title: { absolute: "Zeekaboo | Page not found" }, robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <ShopFrame>
      <section className="container-page py-24 text-center md:py-32">
        <p className="eyebrow mb-4">Error 404</p>
        <h1 className="text-4xl md:text-5xl">We couldn&apos;t find that page</h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] text-ink-3">It may have moved, or the toy may no longer be in our shop.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><ButtonLink href="/shop">Shop all toys</ButtonLink><ButtonLink href="/" variant="secondary">Home</ButtonLink></div>
      </section>
    </ShopFrame>
  );
}
