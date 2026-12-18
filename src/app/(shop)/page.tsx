// Home page – one clear story, each section with its own job: campaign hero, category discovery, team picks, one
// promotion, shop by age, real best sellers, our story, new arrivals, shopping benefits (newsletter in the footer).
// Section order: src/lib/site.ts. Data: one cached request (GET /api/home) whose product sets never overlap.
import type { Metadata } from "next";
import { getBoot, getHome } from "@/lib/server-api";
import { seoMetadata, SeoTags } from "@/lib/seo";
import { SITE } from "@/lib/site";
import type { HomeData } from "@/lib/types";
import { Notice } from "@/components/ui/primitives";
import { Ages, Arrivals, Benefits, BestSellers, Campaign, Categories, Featured, Hero, Story } from "@/components/shop/home/Sections";

export async function generateMetadata(): Promise<Metadata> { return seoMetadata("/"); }

export default async function HomePage() {
  const boot = await getBoot();
  let home: HomeData | null = null;
  try { home = await getHome(); } catch (e) { console.error("Home page toys could not be loaded:", e); }

  const SECTIONS: Record<(typeof SITE.homeSections)[number], React.ReactNode> = {
    hero: <Hero boot={boot} picks={home?.hero || []} />,
    categories: <Categories boot={boot} />,
    featured: <Featured items={home?.featured || []} />,
    campaign: <Campaign boot={boot} home={home} />,
    ages: <Ages home={home} />,
    bestsellers: <BestSellers items={home?.best || []} />,
    story: <Story boot={boot} />,
    arrivals: <Arrivals items={home?.arrivals || []} />,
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
