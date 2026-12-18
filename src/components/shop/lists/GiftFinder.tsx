"use client";
// The gift finder: three choices kept in the page address (so a result can be shared), then the matching toys from
// GET /api/products (only toys in stock). "See all" opens the same filters in the shop.
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ProductList } from "@/lib/types";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";
import { AGE_STYLE, tintFor } from "@/lib/brand";
import { Icon } from "@/components/ui/Icon";
import { ButtonLink, EmptyState, Skeleton, cn } from "@/components/ui/primitives";
import { ProductGrid } from "@/components/shop/product/ProductCard";

const BUDGETS: [id: string, label: string, min: number, max: number][] = [
  ["u1000", "Under Rs 1,000", 0, 1000], ["1-2500", "Rs 1,000 – 2,500", 1000, 2500], ["2500-5000", "Rs 2,500 – 5,000", 2500, 5000], ["5000p", "Rs 5,000 and up", 5000, 0],
];
const AGES = ["0-2", "3-5", "6-8", "9+"];

export function GiftFinder() {
  const { boot } = useStore();
  const sp = useSearchParams(); const router = useRouter(); const path = usePathname();
  const age = AGES.includes(sp.get("age") || "") ? (sp.get("age") as string) : "";
  const budget = BUDGETS.find((b) => b[0] === sp.get("budget"))?.[0] || "";
  const loves = (sp.get("loves") || "").split(",").filter((s) => boot.categories.some((c) => c.slug === s));
  const set = (k: string, v: string) => { const q = new URLSearchParams(sp.toString()); if (v) q.set(k, v); else q.delete(k); router.replace(path + (q.toString() ? "?" + q : ""), { scroll: false }); };
  const toggleLove = (slug: string) => set("loves", (loves.includes(slug) ? loves.filter((x) => x !== slug) : [...loves, slug]).join(","));

  const query = useMemo(() => {
    const q = new URLSearchParams({ stock: "in", sort: "featured", limit: "8" });
    if (age) q.set("age", age);
    const b = BUDGETS.find((x) => x[0] === budget); if (b) { if (b[2]) q.set("min", String(b[2])); if (b[3]) q.set("max", String(b[3])); }
    if (loves.length) q.set("cat", loves.join(","));
    return q;
  }, [age, budget, loves.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const ready = Boolean(age || budget || loves.length);
  const [res, setRes] = useState<ProductList | null>(null); const [err, setErr] = useState(false);
  useEffect(() => {
    if (!ready) { setRes(null); return; }
    let stale = false; setRes(null); setErr(false);
    api<ProductList>("/products?" + query.toString()).then((r) => { if (!stale) setRes(r); }).catch(() => { if (!stale) setErr(true); });
    return () => { stale = true; };
  }, [query, ready]);
  const shopHref = "/shop?" + new URLSearchParams([...query.entries()].filter(([k]) => !["limit", "sort"].includes(k))).toString();

  const step = (n: number, title: string, body: React.ReactNode) => (
    <fieldset className="rounded-[28px] bg-surface p-5 shadow-lift sm:p-7">
      <legend className="sr-only">{title}</legend>
      <p className="flex items-center gap-3 font-display text-xl font-bold"><span className="grid size-9 place-items-center rounded-full bg-ink text-sm text-sun">{n}</span>{title}</p>
      <div className="mt-5">{body}</div>
    </fieldset>
  );
  const chip = (on: boolean, extra?: string) => cn("rounded-full border-2 px-4 py-2.5 text-sm font-semibold transition-all", on ? "border-cobalt bg-cobalt text-white shadow-brand" : "border-line bg-canvas text-ink hover:border-cobalt", extra);

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[400px_1fr]">
      <div className="space-y-4 lg:sticky lg:top-36 lg:self-start">
        {step(1, "Who is it for?", <div className="grid grid-cols-2 gap-2">{AGES.map((a) => { const st = AGE_STYLE[a]; const on = age === a; return (
          <button key={a} type="button" aria-pressed={on} onClick={() => set("age", on ? "" : a)} className={cn("rounded-2xl border-2 p-3 text-left transition-all", on ? "border-cobalt bg-cobalt-50" : cn("border-transparent", st.tint.bg))}>
            <span className="block font-display text-lg font-extrabold">{st.title}</span><span className="text-xs font-medium text-ink-3">{st.line}</span></button>); })}</div>)}
        {step(2, "Your budget", <div className="flex flex-wrap gap-2">{BUDGETS.map(([id, label]) => <button key={id} type="button" aria-pressed={budget === id} onClick={() => set("budget", budget === id ? "" : id)} className={chip(budget === id)}>{label}</button>)}</div>)}
        {step(3, "What do they love?", <div className="flex flex-wrap gap-2">{boot.categories.filter((c) => c.count > 0).map((c) => { const on = loves.includes(c.slug); return (
          <button key={c.slug} type="button" aria-pressed={on} onClick={() => toggleLove(c.slug)} className={cn(chip(on), !on && tintFor(c.slug).bg, !on && "border-transparent")}>{c.name}</button>); })}
          <p className="mt-2 w-full text-xs text-ink-3">Choose any – or none.</p></div>)}
      </div>
      <section aria-live="polite" aria-label="Gift ideas">
        {!ready && (
          <div className="grid h-full min-h-[320px] place-items-center rounded-[28px] border-2 border-dashed border-line-2 p-10 text-center">
            <div><Icon name="gift" size={40} className="mx-auto text-coral" /><p className="mt-4 font-display text-2xl font-bold">Make a choice to see gift ideas</p><p className="mt-1 text-ink-3">Start with their age – it narrows things down the most.</p></div>
          </div>
        )}
        {ready && err && <EmptyState icon="alert" title="Gift ideas could not be loaded" text="Please check your connection and try again." />}
        {ready && !err && !res && <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-[3/4]" />)}</div>}
        {ready && res && (res.items.length ? (
          <>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <p className="font-display text-2xl font-bold">{res.total} gift {res.total === 1 ? "idea" : "ideas"} in stock</p>
              {res.total > res.items.length && <ButtonLink href={shopHref} variant="secondary" size="sm">See all {res.total} <Icon name="arrowR" size={14} /></ButtonLink>}
            </div>
            <ProductGrid items={res.items} className="md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4" />
          </>
        ) : <EmptyState icon="search" title="Nothing matches all three" text="Try a wider budget or fewer interests." />)}
      </section>
    </div>
  );
}
