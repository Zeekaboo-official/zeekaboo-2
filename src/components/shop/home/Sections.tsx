// Home page sections (server-drawn from the shop's real data). Order and choice: src/lib/site.ts → homeSections.
import type { Boot, HomeData, Product, Slide } from "@/lib/types";
import { AGES, rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import { Icon } from "@/components/ui/Icon";
import { ButtonLink, SectionHeading } from "@/components/ui/primitives";
import { ProductImage, ToyArt } from "@/components/shop/product/ProductImage";
import { ProductRail } from "./ProductRail";

// ---------- Hero: the first home page banner with a photo (Admin → Banners), else the shop's own introduction ----------
export function Hero({ boot, picks }: { boot: Boot; picks: Product[] }) {
  const slide: Slide | undefined = boot.settings.slides.find((s) => s.image);
  if (slide) {
    return (
      <section aria-labelledby="heroH" className="container-page pt-6">
        <div className="relative overflow-hidden rounded-card bg-sand">
          <img src={slide.image} alt="" className="h-[440px] w-full object-cover md:h-[560px]" fetchPriority="high" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink/55 via-ink/20 to-transparent" />
          <div className="absolute inset-y-0 left-0 flex max-w-xl flex-col justify-center p-8 text-white md:p-16">
            {slide.tag && <p className="mb-4 text-2xs font-semibold uppercase tracking-[0.16em] text-white/80">{slide.tag}</p>}
            <h1 id="heroH" className="text-[40px] leading-[1.05] text-white md:text-[60px]">{slide.title} {slide.highlight && <em className="font-light">{slide.highlight}</em>}</h1>
            {slide.text && <p className="mt-5 text-[17px] leading-relaxed text-white/85">{slide.text}</p>}
            <div className="mt-8"><ButtonLink href={slide.link || "/shop"} size="lg" variant="secondary" className="border-white">{slide.button || "Shop now"}</ButtonLink></div>
          </div>
        </div>
      </section>
    );
  }
  const tiles = picks.slice(0, 3);
  return (
    <section aria-labelledby="heroH" className="container-page grid items-center gap-12 pb-6 pt-10 md:pt-16 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
      <div className="max-w-xl">
        <p className="eyebrow mb-5">Toys for every age · Karachi</p>
        <h1 id="heroH" className="text-[44px] leading-[1.02] md:text-[64px]">Toys that grow <em className="font-light italic text-berry">with them</em></h1>
        <p className="mt-6 text-[17px] leading-relaxed text-ink-2">Thoughtfully chosen toys, games and gifts – from first rattles to science kits – delivered to your door anywhere in Pakistan.</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink href="/shop" size="lg">Shop all toys</ButtonLink>
          <ButtonLink href="/shop?type=new&sort=new" size="lg" variant="secondary">New arrivals</ButtonLink>
        </div>
        <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-ink-3">
          <li className="flex items-center gap-2"><Icon name="truck" size={17} />Nationwide delivery</li>
          <li className="flex items-center gap-2"><Icon name="cash" size={17} />Cash on delivery</li>
        </ul>
      </div>
      {tiles.length > 0 && (
        <div className="grid grid-cols-2 grid-rows-2 gap-4" aria-label="Featured toys">
          {tiles.map((p, i) => (
            <a key={p.id} href={url.product(p.slug)} className={`group relative overflow-hidden rounded-card bg-sand ${i === 0 ? "row-span-2" : "aspect-[4/3]"}`}>
              <ProductImage image={p.images[0]} alt={p.name} artName={p.art} label={false} eager={i === 0} sizes="(min-width: 1024px) 25vw, 50vw" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" />
              <span className="absolute inset-x-3 bottom-3 rounded-media bg-surface/90 px-3 py-2 backdrop-blur">
                <span className="block truncate text-[13px] font-medium text-ink">{p.name}</span>
                <span className="block text-xs tabular-nums text-ink-3">{rs(p.variants ? p.variants.min : p.price)}</span>
              </span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

// ---------- Shop by category ----------
export function Categories({ boot }: { boot: Boot }) {
  const cats = boot.categories.filter((c) => c.count > 0);
  if (!cats.length) return null;
  return (
    <section aria-labelledby="catH" className="container-page py-16 md:py-24">
      <SectionHeading id="catH" eyebrow="Shop by category" title="Find the right toy" action={<a href="/shop" className="text-sm underline underline-offset-4 decoration-line-2 hover:decoration-ink">Shop all</a>} />
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {cats.slice(0, 12).map((c) => (
          <li key={c.slug}>
            <a href={url.category(c.slug)} className="group block">
              <span className="block aspect-square overflow-hidden rounded-card bg-sand">
                {c.image ? <img src={c.image} alt="" loading="lazy" width={300} height={300} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  : <ToyArt art={c.art} className="p-[22%] transition-transform duration-500 group-hover:scale-[1.05]" />}
              </span>
              <span className="mt-3 block text-[15px] text-ink group-hover:underline group-hover:decoration-line-2 group-hover:underline-offset-4">{c.name}</span>
              <span className="block text-xs text-ink-3">{c.count} {c.count === 1 ? "toy" : "toys"}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- A row of products with a heading ----------
export function ProductSection({ id, eyebrow, title, text, href, link, items, tone }: { id: string; eyebrow: string; title: string; text?: string; href: string; link: string; items: Product[]; tone?: "sand" }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby={id} className={tone === "sand" ? "bg-sand/60 py-16 md:py-24" : "py-16 md:py-24"}>
      <div className="container-page">
        <SectionHeading id={id} eyebrow={eyebrow} title={title} text={text} action={<a href={href} className="text-sm underline underline-offset-4 decoration-line-2 hover:decoration-ink">{link}</a>} />
        <ProductRail items={items} label={title} />
      </div>
    </section>
  );
}

// ---------- One promotional banner: a second banner from the admin portal, else real offers, else gift ideas ----------
export function Promo({ boot, home }: { boot: Boot; home: HomeData | null }) {
  const slide = boot.settings.slides.filter((s) => s.image)[1];
  const off = home?.promo?.maxOff || 0; const saleCount = home?.promo?.saleCount || 0;
  const content = slide ? { eyebrow: slide.tag || "Featured", title: slide.title, text: slide.text, href: slide.link || "/shop", button: slide.button || "Shop now", image: slide.image }
    : off > 0 && saleCount > 0 ? { eyebrow: "Offers", title: `Up to ${off}% off selected toys`, text: `${saleCount} ${saleCount === 1 ? "toy" : "toys"} at a lower price, while stock lasts.`, href: "/shop?type=sale", button: "Shop offers", image: "" }
      : { eyebrow: "Gift ideas", title: "Gifts they'll remember", text: "Gift sets, activity boxes and toys for birthdays and Eid – gift wrapping available.", href: "/category/gifts-activity", button: "Shop gift ideas", image: "" };
  return (
    <section aria-labelledby="promoH" className="container-page py-4">
      <div className="grid overflow-hidden rounded-card bg-ink text-white md:grid-cols-2">
        <div className="flex flex-col justify-center p-10 md:p-16">
          <p className="mb-4 text-2xs font-semibold uppercase tracking-[0.16em] text-white/60">{content.eyebrow}</p>
          <h2 id="promoH" className="text-[32px] leading-tight text-white md:text-[42px]">{content.title}</h2>
          {content.text && <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/75">{content.text}</p>}
          <div className="mt-8"><ButtonLink href={content.href} variant="secondary" size="lg">{content.button}</ButtonLink></div>
        </div>
        <div className="relative min-h-[240px] bg-[#2B2723]">
          {content.image ? <img src={content.image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
            : <div className="absolute inset-0 grid place-items-center"><div className="size-[46%] max-h-[240px] max-w-[240px] opacity-80"><ToyArt art="gift" /></div></div>}
        </div>
      </div>
    </section>
  );
}

// ---------- Shop by age ----------
export function Ages({ home }: { home: HomeData | null }) {
  const pic = (id: string) => (home?.ages?.[id] || []).find((p) => p.images[0]);
  const ART: Record<string, string> = { "0-2": "rattle", "3-5": "blocks", "6-8": "robot", "9+": "flask" };
  return (
    <section aria-labelledby="ageH" className="container-page py-16 md:py-24">
      <SectionHeading id="ageH" eyebrow="Shop by age" title="Right for every stage" text="From first discoveries to big-kid projects." />
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {AGES.map((a) => {
          const p = pic(a.id);
          return (
            <li key={a.id}>
              <a href={`/shop?age=${encodeURIComponent(a.id)}`} className="group relative block aspect-[4/5] overflow-hidden rounded-card bg-sand">
                {p ? <ProductImage image={p.images[0]} alt="" artName={p.art} label={false} imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" />
                  : <ToyArt art={ART[a.id]} className="p-[24%] transition-transform duration-500 group-hover:scale-[1.05]" />}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-canvas via-canvas/80 to-transparent p-5 pt-12">
                  <span className="block font-display text-2xl text-ink">{a.id === "9+" ? "9+ years" : `${a.id.replace("-", "–")} years`}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-2">{a.label}<Icon name="arrowR" size={14} className="transition-transform group-hover:translate-x-1" /></span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------- Why shop with us (real facts from Admin → Settings) ----------
export function Benefits({ boot }: { boot: Boot }) {
  const d = boot.settings.delivery; const pays = boot.paymentOptions.filter((o) => o.available).map((o) => o.id);
  const items: [string, string, string][] = [
    ["truck", "Delivery across Pakistan", d.freeOver ? `Free on orders over ${rs(d.freeOver)}` : `Karachi ${d.karachiDays}, other cities ${d.otherDays}`],
    ["cash", pays.includes("cod") ? "Cash on delivery" : "Easy payment", pays.includes("online") ? "Or pay online by card or wallet" : "Pay when your order arrives"],
    ["shield", "Secure checkout", "Your details are kept private"],
    ["refresh", "Easy returns", "Something not right? We'll help"],
  ];
  return (
    <section aria-label="Why shop with us" className="border-y border-line">
      <ul className="container-page grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {items.map(([ic, t, s]) => (
          <li key={t} className="flex items-start gap-4 py-7 lg:px-8 lg:first:pl-0">
            <Icon name={ic} size={24} className="mt-0.5 shrink-0 text-ink-2" />
            <div><p className="text-[15px] font-medium text-ink">{t}</p><p className="mt-0.5 text-[13px] text-ink-3">{s}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
