// A product: /product/<web-name> (old /p/<name> links are redirected here). Unknown or hidden products → 404.
// Gallery · brand, title, rating · price, options, stock, quantity, Add to bag / Buy now / wishlist / compare ·
// delivery · tabs (Description, Specifications, Reviews, Shipping & returns) · bought together · related · recently viewed.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBoot, getProduct } from "@/lib/server-api";
import { seoMetadata, SeoTags } from "@/lib/seo";
import { dateText, dec, METHOD, PAYOPT, rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import { tintFor } from "@/lib/brand";
import { Icon } from "@/components/ui/Icon";
import { Breadcrumbs, SectionHeading, Stars, cn } from "@/components/ui/primitives";
import { Gallery } from "@/components/shop/product/Gallery";
import { PurchasePanel } from "@/components/shop/product/PurchasePanel";
import { ProductGrid } from "@/components/shop/product/ProductCard";
import { ProductTabs } from "@/components/shop/product/ProductTabs";
import { ReviewForm } from "@/components/shop/product/ReviewForm";
import { BoughtTogether } from "@/components/shop/product/BoughtTogether";
import { RecentlyViewed, TrackView } from "@/components/shop/product/RecentlyViewed";

type P = { params: Promise<{ slug: string }> };
const ageName = (a: string) => (a === "9+" ? "9+ years" : a.replace("-", "–") + " years");

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  if (!(await getProduct(dec(slug)))) return { title: { absolute: "Zeekaboo | Page not found" }, robots: { index: false, follow: true } };
  return seoMetadata("/product/" + encodeURIComponent(dec(slug)));
}

export default async function ProductPage({ params }: P) {
  const { slug } = await params;
  const [d, boot] = await Promise.all([getProduct(dec(slug)), getBoot()]);
  if (!d) notFound();
  const p = d.product;
  const ship = boot.settings.delivery;
  const payNames = (boot.paymentOptions || []).filter((o) => o.available).map((o) => (PAYOPT[o.id] || METHOD[o.method] || [o.id])[0].replace(/ \(.*\)$/, ""));
  const desc = (p.description || "").split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
  const features = p.features || [];
  const rv = d.reviews || { items: [], summary: null };
  const sum = rv.summary;
  const catHref = p.category ? url.category(p.category.slug) : "/shop";
  const subHref = p.category && p.subcategory ? `${catHref}?sub=${encodeURIComponent(p.subcategory.slug)}` : "";
  const options = (p.variantOptions || []).filter((v) => v.active);

  const specs: [string, React.ReactNode][] = [
    ...(p.brand ? [["Brand", <a key="b" href={url.brand(p.brand.slug)} className="underline underline-offset-4 decoration-line-2 hover:decoration-ink">{p.brand.name}</a>] as [string, React.ReactNode]] : []),
    ...(p.sku ? [["SKU", <span key="s" className="tabular-nums">{p.sku}</span>] as [string, React.ReactNode]] : []),
    ...(p.category ? [["Category", <a key="c" href={catHref} className="underline underline-offset-4 decoration-line-2 hover:decoration-ink">{p.category.name}</a>] as [string, React.ReactNode]] : []),
    ...(p.subcategory ? [["Type", <a key="t" href={subHref} className="underline underline-offset-4 decoration-line-2 hover:decoration-ink">{p.subcategory.name}</a>] as [string, React.ReactNode]] : []),
    ...(p.ages.length ? [["Age", p.ages.map(ageName).join(", ")] as [string, React.ReactNode]] : []),
    ...(options.length ? [[p.variants?.label || "Options", options.map((o) => o.name).join(", ")] as [string, React.ReactNode]] : []),
    ...(p.specs || []).filter(([k]) => !/^recommended age$/i.test(k)).map(([k, v]) => [k, v] as [string, React.ReactNode]),
  ];

  const delivery = (
    <ul className="space-y-3 text-sm text-ink-2">
      <li className="flex gap-3"><Icon name="truck" size={19} className="mt-px shrink-0 text-ink-3" /><span><b className="font-medium text-ink">Karachi:</b> {ship.karachiFee ? rs(ship.karachiFee) : "free"} · {ship.karachiDays}</span></li>
      <li className="flex gap-3"><Icon name="box" size={19} className="mt-px shrink-0 text-ink-3" /><span><b className="font-medium text-ink">Rest of Pakistan:</b> {ship.otherFee ? rs(ship.otherFee) : "free"} · {ship.otherDays}</span></li>
      {ship.freeOver > 0 && <li className="flex gap-3"><Icon name="gift" size={19} className="mt-px shrink-0 text-ink-3" /><span>Free delivery on orders over {rs(ship.freeOver)}</span></li>}
      {payNames.length > 0 && <li className="flex gap-3"><Icon name="lock" size={19} className="mt-px shrink-0 text-ink-3" /><span>{payNames.join(" · ")}</span></li>}
    </ul>
  );

  const tabs = [
    { id: "description", label: "Description", content: (
      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="prose-zk max-w-2xl">{desc.length ? desc.map((x, i) => <p key={i}>{x}</p>) : <p>{p.name}.</p>}</div>
        {features.length > 0 && (
          <div><h3 className="mb-4 text-lg">Key features</h3>
            <ul className="space-y-3">{features.map((f) => <li key={f} className="flex gap-3 text-[15px] text-ink-2"><Icon name="check" size={18} className="mt-0.5 shrink-0 text-sage" />{f}</li>)}</ul></div>
        )}
      </div>
    ) },
    { id: "specifications", label: "Specifications", content: (
      <dl className="max-w-2xl divide-y divide-line border-y border-line">
        {specs.map(([k, v]) => <div key={k} className="grid grid-cols-[minmax(120px,38%)_1fr] gap-4 py-3.5 text-[15px]"><dt className="text-ink-3">{k}</dt><dd className="text-ink">{v}</dd></div>)}
      </dl>
    ) },
    { id: "reviews", label: <>Reviews{sum ? <span className="ml-1.5 text-ink-3">({sum.count})</span> : null}</>, content: (
      <div className="grid gap-10 lg:grid-cols-[300px_1fr]">
        <div className="space-y-5">
          {sum ? (
            <div>
              <p className="font-display text-5xl">{sum.average.toFixed(1)}</p>
              <Stars value={sum.average} size={18} className="mt-2" />
              <p className="mt-1 text-sm text-ink-3">{sum.count} rating{sum.count === 1 ? "" : "s"}</p>
              <ul className="mt-5 space-y-1.5">
                {[5, 4, 3, 2, 1].map((n, i) => (
                  <li key={n} className="grid grid-cols-[28px_1fr_24px] items-center gap-2 text-xs text-ink-3"><span>{n} ★</span><span className="h-1.5 overflow-hidden rounded-full bg-sand"><span className="block h-full bg-honey" style={{ width: `${(sum.counts[i] / sum.count) * 100}%` }} /></span><span className="text-right tabular-nums">{sum.counts[i]}</span></li>
                ))}
              </ul>
            </div>
          ) : <p className="text-[15px] text-ink-3">No reviews of this toy yet. Bought it? Tell other families what you think.</p>}
          <ReviewForm slug={p.slug} name={p.name} />
        </div>
        {rv.items.length > 0 && (
          <ul className="divide-y divide-line">
            {rv.items.map((r) => (
              <li key={r.id} className="py-5 first:pt-0">
                <div className="flex flex-wrap items-center gap-3">{r.rating ? <Stars value={r.rating} /> : null}{r.title && <b className="font-medium">{r.title}</b>}</div>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{r.text}</p>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[13px] text-ink-3">
                  <span>{r.name}{r.place ? `, ${r.place}` : ""}</span>
                  {(r.review_date || r.created) && <span>{dateText((r.review_date || r.created) as string)}</span>}
                  {r.verified && <span className="flex items-center gap-1 text-sage"><Icon name="check" size={14} />Verified purchase</span>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    ) },
    { id: "shipping", label: "Shipping & returns", content: (
      <div className="grid max-w-3xl gap-10 md:grid-cols-2">
        <div><h3 className="mb-4 text-lg">Delivery</h3>{delivery}</div>
        <div className="prose-zk"><h3 className="mb-4 mt-0 text-lg">Returns & exchange</h3>
          <p>Something not right? See our <a href="/returns-refunds">returns &amp; exchange policy</a> or <a href="/contact">contact us</a> and we&apos;ll help.</p>
          <p><a href="/shipping-delivery">Shipping &amp; delivery details</a> · <a href="/track-order">Track your order</a></p></div>
      </div>
    ) },
  ];

  return (
    <>
      <SeoTags path={"/product/" + encodeURIComponent(dec(slug))} />
      <TrackView id={p.id} />
      <div className="container-page pt-6">
        <Breadcrumbs items={[["Home", "/"], p.category ? [p.category.name, catHref] : ["Shop", "/shop"], ...(p.subcategory && subHref ? [[p.subcategory.name, subHref] as [string, string]] : []), [p.name]]} />
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
          <div className={cn("self-start rounded-[28px] p-3 sm:p-5 lg:sticky lg:top-32", tintFor(p.category?.slug).bg)}><Gallery p={p} /></div>
          <div className="lg:py-2">
            <p className="eyebrow">
              {p.brand ? <a href={url.brand(p.brand.slug)} className="hover:underline">{p.brand.name}</a> : p.category ? <a href={catHref} className="hover:underline">{p.category.name}</a> : "Zeekaboo"}
            </p>
            <h1 className="mt-3 text-[34px] md:text-[46px]">{p.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-3">
              {sum ? <a href="#reviews" className="flex items-center gap-2 hover:text-ink"><Stars value={sum.average} /><span>{sum.average.toFixed(1)} · {sum.count} review{sum.count === 1 ? "" : "s"}</span></a>
                : <a href="#reviews" className="hover:text-ink">No reviews yet</a>}
              {p.ages.length > 0 && <span className="rounded-full bg-sun-soft px-3 py-1 font-semibold text-[#7a5200]">Ages {p.ages.map(ageName).join(", ").replace(/ years(?=,)/g, "")}</span>}
              {p.sku && <span className="tabular-nums">SKU {p.sku}</span>}
            </div>
            {(features.length > 0 || desc[0]) && (
              <div className="mt-6 border-t border-line pt-6">
                {features.length > 0
                  ? <ul className="space-y-2">{features.slice(0, 4).map((f) => <li key={f} className="flex gap-2.5 text-[15px] text-ink-2"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-mint-soft text-mint-ink"><Icon name="check" size={13} weight={2.4} /></span>{f}</li>)}</ul>
                  : <p className="text-[15px] leading-relaxed text-ink-2">{desc[0]}</p>}
              </div>
            )}
            <div className="mt-6 rounded-[28px] bg-surface p-5 shadow-lift sm:p-7"><PurchasePanel p={p} lowStock={boot.settings.lowStockAlert || 3} sticky /></div>
            <div className="mt-5 rounded-[28px] bg-cobalt-50 p-5 sm:p-7">{delivery}</div>
          </div>
        </div>
        <div className="mt-20"><ProductTabs tabs={tabs} /></div>
        {d.together && d.together.length > 0 && <div className="mt-16"><BoughtTogether p={p} items={d.together} /></div>}
      </div>
      {d.related.length > 0 && (
        <section aria-labelledby="related" className="container-page mt-20">
          <SectionHeading id="related" eyebrow="More to explore" title="You may also like" action={p.category ? <a href={catHref} className="text-[15px] font-semibold text-cobalt hover:underline">All {p.category.name} →</a> : undefined} />
          <ProductGrid items={d.related.slice(0, 4)} />
        </section>
      )}
      <RecentlyViewed exclude={p.id} />
    </>
  );
}
