// Home page – short and focused: hero, categories, top picks (best sellers once there are orders), one promotion,
// shop by age, new arrivals, why shop with us (the newsletter is in the footer). Section order: src/lib/site.ts.
// Data: one cached request (GET /api/home). Product rows never repeat a toy.
import type { Metadata } from "next";
import { getBoot, getHome } from "@/lib/server-api";
import { seoMetadata, SeoTags } from "@/lib/seo";
import { SITE } from "@/lib/site";
import type { HomeData, Product } from "@/lib/types";
import { Notice } from "@/components/ui/primitives";
import { Ages, Benefits, Categories, Hero, ProductSection, Promo } from "@/components/shop/home/Sections";

export async function generateMetadata(): Promise<Metadata> { return seoMetadata("/"); }

export default async function HomePage() {
  const boot = await getBoot();
  let home: HomeData | null = null;
  try { home = await getHome(); } catch (e) { console.error("Home page toys could not be loaded:", e); }

  const shown = new Set<number>();
  const take = (list: Product[] = [], max = 8) => { const items = list.filter((p) => !shown.has(p.id)).slice(0, max); items.forEach((p) => shown.add(p.id)); return items; };
  const heroPicks = take(home?.featured, 3);
  const best = boot.hasSales ? take(home?.best) : [];
  const picks = best.length >= 4 ? [] : take(home?.featured?.length ? home.featured : home?.all);
  const arrivals = take(home?.fresh);

  const SECTIONS: Record<(typeof SITE.homeSections)[number], React.ReactNode> = {
    hero: <Hero boot={boot} picks={heroPicks} />,
    categories: <Categories boot={boot} />,
    featured: best.length >= 4
      ? <ProductSection id="bestH" eyebrow="Families love these" title="Best sellers" href="/shop?sort=best" link="See all best sellers" items={best} tone="sand" />
      : <ProductSection id="picksH" eyebrow="Chosen by our team" title="Our top picks" href="/shop?type=featured" link="See all top picks" items={picks} tone="sand" />,
    promo: <Promo boot={boot} home={home} />,
    ages: <Ages home={home} />,
    arrivals: <ProductSection id="newH" eyebrow="Just in" title="New arrivals" href="/shop?type=new&sort=new" link="See all new arrivals" items={arrivals} />,
    benefits: <Benefits boot={boot} />,
  };

  return (
    <>
      <SeoTags path="/" />
      {!home && <div className="container-page pt-6"><Notice tone="honey">Our toy lists could not be loaded just now. Please try again in a moment. <a href="/shop" className="underline">See all toys</a></Notice></div>}
      {SITE.homeSections.map((name) => <div key={name}>{SECTIONS[name]}</div>)}
    </>
  );
}
