// Gift finder (/gift-finder): age, budget and interests → the matching toys in stock (the shop's own filters).
import type { Metadata } from "next";
import { Suspense } from "react";
import { seoMetadata, SeoTags } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/primitives";
import { BrandIcon } from "@/components/ui/Logo";
import { GiftFinder } from "@/components/shop/lists/GiftFinder";

export async function generateMetadata(): Promise<Metadata> { return seoMetadata("/gift-finder"); }

export default function GiftFinderPage() {
  return (
    <>
      <SeoTags path="/gift-finder" />
      <div className="container-page pt-6">
        <Breadcrumbs items={[["Home", "/"], ["Gift finder"]]} />
        <div className="relative mt-5 overflow-hidden rounded-[32px] bg-cobalt px-6 py-10 text-white sm:px-12 sm:py-14">
          <span aria-hidden="true" className="blob absolute -right-20 -top-24 size-80 bg-coral" />
          <span aria-hidden="true" className="absolute -bottom-20 right-40 size-48 rounded-full bg-sun" />
          <BrandIcon className="absolute bottom-8 right-10 hidden size-32 rotate-6 md:block" bg="#141A3A" edge="#FFC93C" sclera="#FFF8EF" />
          <div className="relative max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-sun">Gift finder</p>
            <h1 className="mt-3 text-[40px] text-white md:text-[60px]">Find the perfect gift</h1>
            <p className="mt-3 text-lg text-white/80">Three quick choices – we&apos;ll show the toys in stock that fit.</p>
          </div>
        </div>
        <Suspense><GiftFinder /></Suspense>
      </div>
    </>
  );
}
