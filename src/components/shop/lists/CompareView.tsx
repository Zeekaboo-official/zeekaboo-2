"use client";
// The comparison table: picture, price, rating, brand, ages, category, availability, options, then every specification
// any of the chosen toys has (a dash where a toy does not list it). Live data from the API; nothing is filled in.
import { useEffect, useState } from "react";
import type { Product, ProductDetail, ProductList } from "@/lib/types";
import { api } from "@/lib/api";
import { useLists } from "@/lib/lists";
import { ageText } from "@/lib/format";
import { url } from "@/lib/addresses";
import { ButtonLink, EmptyState, IconButton, Notice, Price, Skeleton, Stars } from "@/components/ui/primitives";
import { ProductImage } from "@/components/shop/product/ProductImage";
import { QuickAdd } from "@/components/shop/product/QuickAdd";

export function CompareView() {
  const { compare, toggleCompare, wishReady } = useLists();
  const [items, setItems] = useState<Product[] | null>(null);
  const [err, setErr] = useState(false);
  const key = compare.join(",");

  useEffect(() => {
    if (!wishReady) return;
    if (!key) { setItems([]); return; }
    let stale = false;
    (async () => {
      const list = await api<ProductList>(`/products?ids=${key}&limit=4`);
      // the product page data adds SKU, features and specifications
      const full = await Promise.all(list.items.map((p) => api<ProductDetail>("/products/" + encodeURIComponent(p.slug)).then((d) => d.product).catch(() => p)));
      const order = key.split(",").map(Number);
      return full.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    })().then((r) => { if (!stale) { setItems(r); setErr(false); } }).catch(() => { if (!stale) setErr(true); });
    return () => { stale = true; };
  }, [key, wishReady]);

  const shown = (items || []).filter((p) => compare.includes(p.id));
  if (err) return <Notice tone="danger" icon="alert">The comparison could not be loaded. Please check your connection and try again.</Notice>;
  if (!wishReady || items === null) return <Skeleton className="h-96" />;
  if (!shown.length) return (
    <EmptyState icon="compare" title="Nothing to compare yet" text="Open any toy and choose “Compare” to add it here. You can compare up to four.">
      <ButtonLink href="/shop">Browse toys</ButtonLink>
    </EmptyState>
  );

  const specNames = [...new Set(shown.flatMap((p) => (p.specs || []).map(([k]) => k)))];
  const rows: [string, (p: Product) => React.ReactNode][] = [
    ["Price", (p) => <Price price={p.variants ? p.variants.min : p.price} compare_at={p.variants ? null : p.compare_at} from={Boolean(p.variants && p.variants.min !== p.variants.max)} />],
    ["Rating", (p) => (p.rating && p.rating.count ? <span className="inline-flex items-center gap-2"><Stars value={p.rating.average} /><span className="text-ink-3">({p.rating.count})</span></span> : <span className="text-ink-3">No reviews yet</span>)],
    ["Brand", (p) => (p.brand ? <a className="hover:underline" href={url.brand(p.brand.slug)}>{p.brand.name}</a> : "—")],
    ["Age", (p) => (p.ages.length ? ageText(p.ages) : "—")],
    ["Category", (p) => p.category?.name || "—"],
    ["Availability", (p) => (p.stock > 0 ? <span className="text-sage">In stock</span> : <span className="text-danger">Out of stock</span>)],
    ["Options", (p) => (p.variants ? `${p.variants.count} ${p.variants.label.toLowerCase()} options` : "—")],
    ["SKU", (p) => p.sku || "—"],
    ...specNames.map((n) => [n, (p: Product) => (p.specs || []).find(([k]) => k === n)?.[1] || "—"] as [string, (p: Product) => React.ReactNode]),
  ];

  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[640px] table-fixed border-collapse text-sm">
        <caption className="sr-only">Comparison of {shown.length} toys</caption>
        <colgroup><col className="w-32 md:w-44" />{shown.map((p) => <col key={p.id} />)}</colgroup>
        <thead>
          <tr>
            <td />
            {shown.map((p) => (
              <th key={p.id} scope="col" className="px-3 pb-5 text-left align-top font-normal">
                <div className="relative">
                  <a href={url.product(p.slug)} className="block aspect-square overflow-hidden rounded-media bg-sand">
                    <ProductImage image={p.images[0]} alt={p.name} artName={p.art} sizes="240px" label={false} />
                  </a>
                  <IconButton label={`Remove ${p.name} from comparison`} icon="close" size={16} onClick={() => toggleCompare(p)} className="absolute right-2 top-2 size-8 bg-surface/90 shadow-lift" />
                </div>
                <a href={url.product(p.slug)} className="mt-3 line-clamp-2 font-medium leading-snug hover:underline">{p.name}</a>
                {p.stock > 0 && <QuickAdd p={p} className="mt-3 w-full" />}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, cell]) => (
            <tr key={label} className="border-t border-line">
              <th scope="row" className="py-3 pr-3 text-left align-top text-xs font-medium uppercase tracking-[0.08em] text-ink-3">{label}</th>
              {shown.map((p) => <td key={p.id} className="px-3 py-3 align-top text-ink-2">{cell(p)}</td>)}
            </tr>
          ))}
          <tr className="border-t border-line">
            <th scope="row" className="py-3 pr-3 text-left align-top text-xs font-medium uppercase tracking-[0.08em] text-ink-3">Highlights</th>
            {shown.map((p) => (
              <td key={p.id} className="px-3 py-3 align-top text-ink-2">
                {p.features && p.features.length ? <ul className="list-disc space-y-1 pl-4">{p.features.slice(0, 5).map((f, i) => <li key={i}>{f}</li>)}</ul> : "—"}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
