// Home page sections (server-drawn from the shop's real data). Order: src/lib/site.ts → homeSections.
// Each section has one job and its own layout; product sections never repeat a toy (the backend hands out unique
// sets – backend/controllers/store.controller.js → homeData). Nothing here is invented: counts, prices, offers and
// best sellers are live figures, and a section with nothing real to show is left out.
import type { Boot, HomeData, Product, ProductImage as Img } from "@/lib/types";
import { url } from "@/lib/addresses";
import { rs } from "@/lib/format";
import { AGE_STYLE, tint, tintFor } from "@/lib/brand";
import { Icon } from "@/components/ui/Icon";
import { BrandIcon } from "@/components/ui/Logo";
import { ButtonLink, SectionHeading, cn } from "@/components/ui/primitives";
import { ProductCard } from "@/components/shop/product/ProductCard";
import { ToyArt } from "@/components/shop/product/ProductImage";
import { ProductRail } from "./ProductRail";

const AGES = ["0-2", "3-5", "6-8", "9+"] as const;

// A toy photo (or its drawing) filling a shape
function Pic({ p, img, art, className, sizes = "40vw", eager }: { p?: Product | null; img?: Img | null; art?: string | null; className?: string; sizes?: string; eager?: boolean }) {
  const image = img ?? p?.images?.[0];
  return image
    ? <img src={image.large} srcSet={`${image.small} 480w, ${image.large} 1200w`} sizes={sizes} alt={image.alt || p?.name || ""} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className={cn("size-full object-cover", className)} />
    : <span className={cn("grid size-full place-items-center", className)}><span className="block size-[62%]"><ToyArt art={art || p?.art || "blocks"} /></span></span>;
}

// ---------- 1. Hero: a campaign composition ----------
export function Hero({ boot, picks }: { boot: Boot; picks: Product[] }) {
  const slide = boot.settings.slides.find((s) => s.image);
  const d = boot.settings.delivery;
  const title = slide?.title || "Toys that make every day a little brighter";
  const highlight = slide?.highlight || "brighter";
  const at = title.indexOf(highlight);
  const [before, after] = at >= 0 ? [title.slice(0, at), title.slice(at + highlight.length)] : [title + " ", ""];
  const main = picks[0]; const second = picks[1]; const third = picks[2];
  return (
    <section aria-labelledby="heroH" className="relative overflow-hidden">
      <span aria-hidden="true" className="blob absolute -left-40 top-24 size-[420px] bg-sun/25" />
      <div className="container-page relative grid items-center gap-12 pb-16 pt-8 md:pb-24 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pt-14">
        <div className="animate-rise">
          <p className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-[13px] font-semibold text-ink shadow-lift"><span className="size-2 rounded-full bg-coral" />{slide?.tag || "A toy shop in Karachi · delivering across Pakistan"}</p>
          <h1 id="heroH" className="mt-6 text-[46px] leading-[0.98] sm:text-[64px] xl:text-[80px]">
            {before}{at >= 0 && <span className="relative inline-block text-cobalt">{highlight}<svg aria-hidden="true" viewBox="0 0 300 24" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full text-coral sm:h-4"><path d="M3 15 C 60 4, 140 4, 297 13" stroke="currentColor" strokeWidth="7" fill="none" strokeLinecap="round" /></svg></span>}{after}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-3">{slide?.text || "Building sets, plush friends, science kits, ride-ons and games – hand-picked for every age and delivered to your door."}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={slide?.link || "/shop"} size="lg">{slide?.button || "Shop all toys"}<Icon name="arrowR" size={18} /></ButtonLink>
            <ButtonLink href="/gift-finder" size="lg" variant="secondary"><Icon name="gift" size={18} />Find a gift</ButtonLink>
          </div>
          <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink-2">
            <li className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-full bg-mint-soft text-mint-ink"><Icon name="truck" size={16} /></span>{d.freeOver ? `Free delivery over ${rs(d.freeOver)}` : "Delivery across Pakistan"}</li>
            <li className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-full bg-sun-soft text-[#7a5200]"><Icon name="cash" size={16} /></span>Cash on delivery</li>
          </ul>
        </div>
        <div className="relative mx-auto aspect-[1/0.92] w-full max-w-[620px]">
          <span aria-hidden="true" className="absolute right-[4%] top-[2%] size-[72%] rounded-full bg-cobalt" />
          <span aria-hidden="true" className="blob absolute bottom-[2%] left-[2%] size-[44%] bg-coral" />
          <span aria-hidden="true" className="absolute bottom-[8%] right-[2%] size-[16%] rounded-full bg-sun" />
          <div className="absolute right-[10%] top-[8%] size-[60%] overflow-hidden rounded-full border-[10px] border-canvas bg-cobalt-soft shadow-pop">
            {slide?.image ? <img src={slide.image} alt={slide.title || ""} className="size-full object-cover" fetchPriority="high" /> : <Pic p={main} eager sizes="(min-width:1024px) 30vw, 60vw" />}
          </div>
          {second && <a href={url.product(second.slug)} aria-label={second.name} className="absolute bottom-[6%] left-[6%] size-[36%] overflow-hidden rounded-[32%] border-[8px] border-canvas bg-sun-soft shadow-pop animate-float"><Pic p={second} sizes="20vw" /></a>}
          {third && <a href={url.product(third.slug)} aria-label={third.name} className="absolute bottom-[26%] right-0 size-[26%] overflow-hidden rounded-full border-[6px] border-canvas bg-mint-soft shadow-pop transition-transform hover:rotate-3"><Pic p={third} sizes="15vw" /></a>}
          {main && !slide?.image && (
            <a href={url.product(main.slug)} className="absolute left-[2%] top-[18%] max-w-[46%] rounded-2xl bg-surface px-4 py-3 shadow-pop transition-transform hover:-translate-y-0.5">
              <span className="block truncate text-[13px] font-semibold text-ink">{main.name}</span>
              <span className="font-display text-lg font-extrabold text-cobalt">{rs(main.price)}</span>
            </a>
          )}
          <BrandIcon className="absolute -top-2 left-[34%] size-[17%] -rotate-12" bg="#FF6A55" edge="#FFC93C" />
        </div>
      </div>
    </section>
  );
}

// ---------- 2. Categories: a bento of colourful tiles ----------
export function Categories({ boot }: { boot: Boot }) {
  const cats = boot.categories.filter((c) => c.count > 0);
  if (!cats.length) return null;
  const shown = cats.slice(0, 7);
  return (
    <section aria-labelledby="catH" className="container-page py-16 md:py-20">
      <SectionHeading id="catH" eyebrow="Explore" title="Find their next favourite" action={<a href="/shop" className="text-[15px] font-semibold text-cobalt hover:underline">All {cats.length} categories →</a>} />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 md:grid-rows-2">
        {shown.map((c, i) => {
          const t = tintFor(c.slug); const img = c.image ? { small: c.image, large: c.image } : c.cover; const big = i === 0;
          return (
            <li key={c.slug} className={cn(big && "col-span-2 md:row-span-2")}>
              <a href={url.category(c.slug)} className={cn("group relative flex h-full min-h-[170px] flex-col justify-between overflow-hidden rounded-card p-5 transition-transform duration-300 hover:-translate-y-1", t.bg, big && "min-h-[300px] md:min-h-full md:p-8")}>
                <span className="relative z-10">
                  <span className={cn("block font-display font-extrabold leading-tight text-ink", big ? "text-[30px] md:text-[40px]" : "text-[19px] md:text-[21px]")}>{c.name}</span>
                  <span className={cn("mt-1 block text-sm font-semibold", t.text)}>{c.count} toys</span>
                  {big && c.description && <span className="mt-3 hidden max-w-xs text-[15px] text-ink-2 md:block">{c.description}</span>}
                </span>
                <span className={cn("absolute overflow-hidden rounded-full border-[6px] border-white/70 shadow-lift transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105", big ? "-bottom-6 -right-6 size-[62%] md:size-[66%]" : "-bottom-5 -right-5 size-[58%]")}>
                  {img ? <img src={big ? img.large : img.small} alt="" loading="lazy" className="size-full object-cover" /> : <span className="grid size-full place-items-center bg-white/60"><span className="block size-[60%]"><ToyArt art={c.art} /></span></span>}
                </span>
                <span className="relative z-10 grid size-10 place-items-center rounded-full bg-white text-ink transition-colors group-hover:bg-ink group-hover:text-white"><Icon name="arrowR" size={18} /></span>
              </a>
            </li>
          );
        })}
        {cats.length > shown.length && (
          <li><a href="/shop" className="flex h-full min-h-[170px] flex-col justify-between rounded-card bg-ink p-5 text-white transition-transform hover:-translate-y-1">
            <span className="font-display text-[21px] font-extrabold">And {cats.length - shown.length} more</span>
            <span className="line-clamp-3 text-sm text-white/70">{cats.slice(shown.length).map((c) => c.name).join(" · ")}</span>
          </a></li>
        )}
      </ul>
    </section>
  );
}

// ---------- 3. Featured collection: one hero toy + curated picks ----------
export function Featured({ items }: { items: Product[] }) {
  if (items.length < 4) return null;
  const [lead, ...rest] = items;
  return (
    <section aria-labelledby="featH" className="bg-cobalt-50 py-16 md:py-24">
      <div className="container-page">
        <SectionHeading id="featH" eyebrow="Top picks" title="Chosen by our team" text="The toys we'd wrap for a birthday, pack for a trip or save for a rainy afternoon." action={<a href="/shop?type=featured" className="text-[15px] font-semibold text-cobalt hover:underline">See all top picks →</a>} />
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-[1.1fr_2fr]">
          <a href={url.product(lead.slug)} className="group relative flex min-h-[440px] flex-col justify-end overflow-hidden rounded-card bg-cobalt p-7 text-white">
            <span className="absolute inset-x-6 bottom-40 top-6 overflow-hidden rounded-[26px] bg-cobalt-soft"><Pic p={lead} sizes="(min-width:1024px) 30vw, 90vw" className="transition-transform duration-700 group-hover:scale-105" /></span>
            <span className="relative"><span className="inline-block rounded-full bg-sun px-3 py-1 text-xs font-bold text-ink">Staff favourite</span>
              <span className="mt-3 block font-display text-[28px] font-extrabold leading-tight">{lead.name}</span>
              <span className="mt-1 flex items-center gap-3 font-display text-xl font-bold">{rs(lead.price)}<span className="inline-flex items-center gap-1 text-sm font-semibold text-sun">Shop now <Icon name="arrowR" size={14} /></span></span></span>
          </a>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">{rest.slice(0, 6).map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </div>
      </div>
    </section>
  );
}

// ---------- 4. Editorial campaign: one focused promotion ----------
export function Campaign({ boot, home }: { boot: Boot; home: HomeData | null }) {
  const banner = boot.settings.slides.filter((s) => s.image)[1];
  const c = home?.campaign;
  if (banner) return (
    <section aria-labelledby="campH" className="container-page py-16 md:py-20">
      <div className="relative grid overflow-hidden rounded-[32px] bg-ink text-white md:grid-cols-2">
        <div className="relative z-10 flex flex-col justify-center p-8 md:p-14">
          {banner.tag && <p className="text-xs font-bold uppercase tracking-[0.16em] text-sun">{banner.tag}</p>}
          <h2 id="campH" className="mt-3 text-[36px] text-white md:text-[52px]">{banner.title}</h2>
          {banner.text && <p className="mt-4 max-w-md text-lg text-white/75">{banner.text}</p>}
          <div className="mt-8"><ButtonLink href={banner.link || "/shop"} variant="accent" size="lg">{banner.button || "Shop now"}</ButtonLink></div>
        </div>
        <div className="relative min-h-[280px]"><img src={banner.image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /></div>
      </div>
    </section>
  );
  if (c && c.maxOff > 0) return (
    <section aria-labelledby="campH" className="container-page py-16 md:py-20">
      <div className="relative overflow-hidden rounded-[32px] bg-coral">
        <span aria-hidden="true" className="blob absolute -right-24 -top-28 size-[460px] bg-sun" />
        <span aria-hidden="true" className="absolute bottom-[-120px] right-[30%] size-64 rounded-full bg-[#FF8A78]" />
        <div className="relative grid items-center gap-8 p-8 md:grid-cols-[1.2fr_1fr] md:p-14">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink/70">Offers on now</p>
            <h2 id="campH" className="mt-3 text-[44px] text-ink md:text-[68px]">Up to {c.maxOff}% off</h2>
            <p className="mt-3 max-w-md text-lg font-medium text-ink/80">{c.saleCount} {c.saleCount === 1 ? "toy" : "toys"} at a lower price while stock lasts – every saving is measured against the price we sold it for before.</p>
            <div className="mt-8"><ButtonLink href="/collections/on-offer" size="lg" className="bg-ink! shadow-none! hover:bg-ink-2!">Shop the offers<Icon name="arrowR" size={18} /></ButtonLink></div>
          </div>
          {c.toy && (
            <a href={url.product(c.toy.slug)} className="group relative mx-auto aspect-square w-full max-w-[380px]">
              <span className="absolute inset-0 overflow-hidden rounded-full border-[10px] border-white/70 bg-white shadow-pop"><Pic p={c.toy} sizes="30vw" className="transition-transform duration-700 group-hover:scale-105" /></span>
              <span className="absolute -left-2 top-6 rotate-[-8deg] rounded-2xl bg-ink px-4 py-3 text-white shadow-pop"><span className="block text-[11px] font-bold uppercase tracking-wider text-sun">Biggest saving</span><span className="font-display text-xl font-extrabold">{rs(c.toy.price)}</span> <s className="text-sm text-white/60">{rs(c.toy.compare_at || 0)}</s></span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
  // No offers right now: invite people to the gift finder instead (a real tool, not a made-up promotion)
  return (
    <section aria-labelledby="campH" className="container-page py-16 md:py-20">
      <div className="relative overflow-hidden rounded-[32px] bg-cobalt p-8 text-white md:p-14">
        <span aria-hidden="true" className="blob absolute -right-20 -top-24 size-96 bg-coral" />
        <BrandIcon className="absolute bottom-6 right-10 hidden size-44 rotate-6 md:block" bg="#141A3A" edge="#FFC93C" sclera="#FFF8EF" />
        <div className="relative max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-sun">Gift finder</p>
          <h2 id="campH" className="mt-3 text-[40px] text-white md:text-[56px]">The right gift in three taps</h2>
          <p className="mt-4 text-lg text-white/80">Tell us their age, your budget and what they love – we'll show the toys that fit.</p>
          <div className="mt-8"><ButtonLink href="/gift-finder" variant="accent" size="lg">Start the gift finder<Icon name="arrowR" size={18} /></ButtonLink></div>
        </div>
      </div>
    </section>
  );
}

// ---------- 5. Shop by age ----------
export function Ages({ home }: { home: HomeData | null }) {
  return (
    <section aria-labelledby="ageH" className="container-page py-16 md:py-20">
      <SectionHeading id="ageH" eyebrow="Shop by age" title="Right for every stage" text="Age guidance on every toy, from first rattles to big-kid projects." />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {AGES.map((a) => {
          const st = AGE_STYLE[a]; const info = home?.ages?.[a];
          return (
            <li key={a}>
              <a href={`/shop?age=${encodeURIComponent(a)}`} className={cn("group flex h-full flex-col items-center rounded-card px-4 pb-6 pt-6 text-center transition-transform duration-300 hover:-translate-y-1", st.tint.bg)}>
                <span className="relative block aspect-square w-[78%] overflow-hidden rounded-full border-[6px] border-white shadow-lift">
                  <Pic img={info?.image || null} art={info?.art || "blocks"} sizes="22vw" className="bg-white/60 transition-transform duration-500 group-hover:scale-110" />
                </span>
                <span className="mt-5 font-display text-[26px] font-extrabold text-ink md:text-[30px]">{st.title}</span>
                <span className={cn("mt-1 text-sm font-semibold", st.tint.text)}>{st.line}</span>
                {info && info.count > 0 && <span className="mt-3 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-ink-2">{info.count} toys</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------- 6. Best sellers (real orders only) ----------
export function BestSellers({ items }: { items: Product[] }) {
  if (items.length < 4) return null;
  return (
    <section aria-labelledby="bestH" className="bg-sun-soft py-16 md:py-24">
      <div className="container-page">
        <SectionHeading id="bestH" eyebrow="Best sellers" title="What families are buying" text="Ranked by real orders in our shop." action={<a href="/shop?sort=best" className="text-[15px] font-semibold text-cobalt hover:underline">See all best sellers →</a>} />
        <ProductRail items={items} label="best sellers" ranked />
      </div>
    </section>
  );
}

// ---------- 7. Brand story (no invented figures) ----------
export function Story({ boot }: { boot: Boot }) {
  const S = boot.settings;
  const points: [string, string, string, string][] = [
    ["sparkle", "Picked with care", "Every toy is chosen for how it plays, how long it lasts and how safe it is.", "bg-cobalt-soft text-cobalt"],
    ["star", "Age guidance you can trust", "Clear age ranges on every product, so gifts land just right.", "bg-coral-soft text-coral-ink"],
    ["store", S.address ? "A real shop you can visit" : "Real people to talk to", S.address ? `Come and play at ${S.address}${S.hours ? ` – ${S.hours}` : ""}.` : "Questions about a toy? Our team is happy to help.", "bg-mint-soft text-mint-ink"],
  ];
  return (
    <section aria-labelledby="storyH" className="container-page py-16 md:py-24">
      <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div className="relative mx-auto aspect-square w-full max-w-[460px]">
          <span aria-hidden="true" className="absolute inset-[6%] rounded-full bg-lavender-soft" />
          <span aria-hidden="true" className="blob absolute right-0 top-[4%] size-[34%] bg-sun" />
          <span aria-hidden="true" className="absolute bottom-[6%] left-[2%] size-[24%] rounded-full bg-mint" />
          <BrandIcon className="absolute left-1/2 top-1/2 size-[58%] -translate-x-1/2 -translate-y-1/2 -rotate-6 drop-shadow-xl" title="Peeko, the Zeekaboo mascot" />
        </div>
        <div>
          <p className="eyebrow">Our story</p>
          <h2 id="storyH" className="mt-3 text-[34px] md:text-[48px]">Peekaboo is how play begins</h2>
          <p className="mt-5 text-lg leading-relaxed text-ink-3">That first giggle when someone hides and pops back out is where curiosity starts. {S.storeName || "Zeekaboo"} is a family toy shop{S.address ? " in Karachi" : ""} built around that feeling – toys that surprise, teach and bring people together.</p>
          <ul className="mt-8 space-y-5">
            {points.map(([icon, title, text, c]) => (
              <li key={title} className="flex gap-4"><span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", c)}><Icon name={icon} size={22} /></span><span><span className="block font-display text-lg font-bold">{title}</span><span className="text-[15px] text-ink-3">{text}</span></span></li>
            ))}
          </ul>
          <div className="mt-8"><ButtonLink href="/about" variant="secondary">More about us</ButtonLink></div>
        </div>
      </div>
    </section>
  );
}

// ---------- 8. New arrivals ----------
export function Arrivals({ items }: { items: Product[] }) {
  if (items.length < 4) return null;
  return (
    <section aria-labelledby="newH" className="container-page py-16 md:py-20">
      <SectionHeading id="newH" eyebrow="Just landed" title="New arrivals" action={<a href="/shop?type=new&sort=new" className="text-[15px] font-semibold text-cobalt hover:underline">See everything new →</a>} />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">{items.slice(0, 8).map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </section>
  );
}

// ---------- 9. Shopping benefits (the only place they appear) ----------
export function Benefits({ boot }: { boot: Boot }) {
  const d = boot.settings.delivery; const pays = boot.paymentOptions.filter((o) => o.available).map((o) => o.id);
  const items: [string, string, string, number][] = [
    ["truck", "Delivery across Pakistan", d.freeOver ? `Free on orders over ${rs(d.freeOver)}` : `Karachi ${d.karachiDays}, other cities ${d.otherDays}`, 0],
    ["cash", pays.includes("cod") ? "Cash on delivery" : "Easy payment", pays.includes("online") ? "Or pay securely by card or wallet" : "Pay when your order arrives", 2],
    ["refresh", "Easy returns", "Something not right? We'll sort it out", 3],
    ["shield", "Secure checkout", "Your details stay private", 4],
  ];
  return (
    <section aria-label="Why shop with us" className="container-page pb-8 pt-4">
      <ul className="grid gap-3 rounded-[28px] bg-surface p-4 shadow-lift sm:grid-cols-2 lg:grid-cols-4 lg:p-6">
        {items.map(([icon, title, text, t]) => (
          <li key={title} className="flex items-center gap-4 rounded-2xl p-3">
            <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", tint(t).bg, tint(t).text)}><Icon name={icon} size={22} /></span>
            <span><span className="block font-display text-[17px] font-bold">{title}</span><span className="text-sm text-ink-3">{text}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
