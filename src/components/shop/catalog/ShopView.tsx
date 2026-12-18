"use client";
// Product list with filters: Shop all, search results, category and brand pages.
// Filters (a column on computers, a panel on phones and tablets): category, type, brand, age, price, availability and
// collection. Every change updates the page address; the server then draws the new list (complete without JavaScript
// and for search engines). Pages are numbered (?page=2…).
import { useEffect, useOptimistic, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Category, Named, ProductList } from "@/lib/types";
import { rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import { Icon } from "@/components/ui/Icon";
import { Button, ButtonLink, EmptyState, cn } from "@/components/ui/primitives";
import { ProductGrid } from "@/components/shop/product/ProductCard";
import { AGE_LABEL, activeCount, EMPTY_FILTERS, sortsFor, toQuery, typesFor, PAGE_SIZE, type ShopState } from "./shop-state";

interface Props { state: ShopState; base: string; page: number; category?: Category | null; brand?: Named | null; categories: Category[]; hasSales: boolean; first: ProductList | null; error?: string }

function Group({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group border-b border-line py-4 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-ink">{title}<Icon name="chevD" size={16} className="text-ink-3 transition-transform group-open:rotate-180" /></summary>
      <div className="mt-3 space-y-1">{children}</div>
    </details>
  );
}
function Check({ checked, onChange, label, count, type = "checkbox", name }: { checked: boolean; onChange(): void; label: string; count?: number; type?: "checkbox" | "radio"; name?: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-media py-1.5 text-sm text-ink-2 hover:text-ink">
      <input type={type} name={name} checked={checked} onChange={onChange} className="size-4 shrink-0 cursor-pointer accent-cobalt" />
      <span className="flex-1">{label}</span>{count !== undefined && <span className="text-xs tabular-nums text-ink-4">{count}</span>}
    </label>
  );
}

export function ShopView({ state: fromServer, base, page, category, brand, categories, hasSales, first, error }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setShown] = useOptimistic(fromServer);
  const [open, setOpen] = useState(false);
  const [price, setPrice] = useState({ min: state.min ? String(state.min) : "", max: state.max ? String(state.max) : "" });
  const [priceErr, setPriceErr] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => { setPrice({ min: fromServer.min ? String(fromServer.min) : "", max: fromServer.max ? String(fromServer.max) : "" }); }, [fromServer.min, fromServer.max]);

  const go = (next: ShopState) => start(() => { setShown(next); router.replace(base + toQuery(next), { scroll: false }); });
  const set = (patch: Partial<ShopState>) => go({ ...state, ...patch });
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const clearAll = () => go({ ...state, ...EMPTY_FILTERS });
  const applyPrice = (e?: FormEvent) => {
    e?.preventDefault();
    const min = Math.max(0, parseInt(price.min, 10) || 0), max = Math.max(0, parseInt(price.max, 10) || 0);
    if (min && max && min > max) { setPriceErr("The minimum must be lower than the maximum."); return; }
    setPriceErr(""); if (min !== state.min || max !== state.max) set({ min, max });
  };

  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add("locked");
    panel.current?.querySelector<HTMLElement>("[data-close]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab" || !panel.current) return;
      const f = [...panel.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input,select,summary")].filter((x) => x.offsetParent !== null);
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const btn = opener.current;
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("locked"); btn?.focus(); };
  }, [open]);

  const items = first?.items || [];
  const total = first?.total || 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const n = activeCount(state);
  const types = typesFor(hasSales);
  const totalText = `${total} ${total === 1 ? "toy" : "toys"}`;
  const facets = first?.facets || { brands: [], subcategories: [] };
  const subOpts = [...facets.subcategories, ...state.subs.filter((s) => !facets.subcategories.some((x) => x.slug === s)).map((s) => ({ slug: s, name: s.replace(/-/g, " "), count: 0 }))];
  const brandOpts = [...facets.brands, ...state.brands.filter((s) => !facets.brands.some((x) => x.slug === s)).map((s) => ({ slug: s, name: s.replace(/-/g, " "), count: 0 }))];

  const chips: [string, string, string][] = [];
  if (state.q) chips.push(["q", "", `“${state.q}”`]);
  state.cats.forEach((s) => chips.push(["cat", s, categories.find((c) => c.slug === s)?.name || s]));
  state.subs.forEach((s) => chips.push(["sub", s, subOpts.find((x) => x.slug === s)?.name || s]));
  state.brands.forEach((s) => chips.push(["brand", s, brandOpts.find((x) => x.slug === s)?.name || s]));
  state.ages.forEach((a) => chips.push(["age", a, AGE_LABEL[a] || a]));
  if (state.min) chips.push(["min", "", "From " + rs(state.min)]);
  if (state.max) chips.push(["max", "", "Up to " + rs(state.max)]);
  if (state.stock) chips.push(["stock", "", state.stock === "in" ? "In stock" : "Out of stock"]);
  if (state.rating) chips.push(["rating", "", `${state.rating}★ & up`]);
  state.types.forEach((t) => chips.push(["type", t, types.find(([v]) => v === t)?.[1] || t]));
  const removeChip = (k: string, v: string) => {
    const patch: Partial<ShopState> = k === "q" ? { q: "" } : k === "cat" ? { cats: state.cats.filter((x) => x !== v) } : k === "sub" ? { subs: state.subs.filter((x) => x !== v) }
      : k === "brand" ? { brands: state.brands.filter((x) => x !== v) } : k === "age" ? { ages: state.ages.filter((x) => x !== v) } : k === "type" ? { types: state.types.filter((x) => x !== v) }
        : k === "min" ? { min: 0 } : k === "max" ? { max: 0 } : k === "rating" ? { rating: 0 } : { stock: "" };
    set(patch);
  };
  const pageHref = (pg: number) => { const q = toQuery(fromServer); return base + (q ? q + (pg > 1 ? `&page=${pg}` : "") : pg > 1 ? `?page=${pg}` : ""); };

  const filters = (
    <form onSubmit={applyPrice} noValidate>
      {category ? (
        <Group title="Categories">
          <a href="/shop" className="block py-1.5 text-sm text-ink-2 hover:text-ink">All toys</a>
          {categories.map((c) => <a key={c.slug} href={url.category(c.slug)} aria-current={c.slug === category.slug ? "page" : undefined} className={cn("flex justify-between py-1.5 text-sm", c.slug === category.slug ? "font-medium text-ink" : "text-ink-2 hover:text-ink")}>{c.name}<span className="text-xs text-ink-4">{c.count}</span></a>)}
        </Group>
      ) : (
        <Group title="Category">{categories.map((c) => <Check key={c.slug} checked={state.cats.includes(c.slug)} onChange={() => set({ cats: toggle(state.cats, c.slug) })} label={c.name} count={c.count} />)}</Group>
      )}
      {subOpts.length > 0 && <Group title="Type"><div className="max-h-64 overflow-y-auto pr-1">{subOpts.map((x) => <Check key={x.slug} checked={state.subs.includes(x.slug)} onChange={() => set({ subs: toggle(state.subs, x.slug) })} label={x.name} count={x.count} />)}</div></Group>}
      {!brand && brandOpts.length > 0 && <Group title="Brand"><div className="max-h-64 overflow-y-auto pr-1">{brandOpts.map((x) => <Check key={x.slug} checked={state.brands.includes(x.slug)} onChange={() => set({ brands: toggle(state.brands, x.slug) })} label={x.name} count={x.count} />)}</div></Group>}
      <Group title="Age">{Object.entries(AGE_LABEL).map(([id, label]) => <Check key={id} checked={state.ages.includes(id)} onChange={() => set({ ages: toggle(state.ages, id) })} label={label} />)}</Group>
      <Group title="Price">
        <div className="flex items-center gap-2">
          <label className="flex-1"><span className="sr-only">Minimum price</span><input type="number" min={0} step={50} inputMode="numeric" placeholder="Min Rs" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} onBlur={() => applyPrice()} className="h-10 w-full rounded-field border border-line-2 bg-surface px-3 text-sm focus:border-ink focus:outline-none" /></label>
          <span className="text-ink-4">–</span>
          <label className="flex-1"><span className="sr-only">Maximum price</span><input type="number" min={0} step={50} inputMode="numeric" placeholder="Max Rs" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} onBlur={() => applyPrice()} className="h-10 w-full rounded-field border border-line-2 bg-surface px-3 text-sm focus:border-ink focus:outline-none" /></label>
          <Button type="submit" size="sm" variant="secondary">Go</Button>
        </div>
        {priceErr && <p className="mt-2 text-[13px] text-danger" role="alert">{priceErr}</p>}
      </Group>
      <Group title="Availability" defaultOpen={Boolean(state.stock)}>
        {([["", "All"], ["in", "In stock"], ["out", "Out of stock"]] as const).map(([v, l]) => <Check key={v || "all"} type="radio" name="stock" checked={state.stock === v} onChange={() => set({ stock: v })} label={l} />)}
      </Group>
      {(state.rating > 0 || ((facets as { rated?: number }).rated || 0) > 0) && (
        <Group title="Customer rating" defaultOpen={state.rating > 0}>
          {([[0, "Any rating"], [4, "4★ & up"], [5, "5★ only"]] as const).map(([v, l]) => <Check key={v} type="radio" name="rating" checked={state.rating === v} onChange={() => set({ rating: v })} label={l} count={v === 4 ? (facets as { rated?: number }).rated : undefined} />)}
          <p className="mt-1 text-xs text-ink-3">From published customer reviews.</p>
        </Group>
      )}
      <Group title="Collections" defaultOpen={state.types.length > 0}>{types.map(([v, l]) => <Check key={v} checked={state.types.includes(v)} onChange={() => set({ types: toggle(state.types, v) })} label={l} />)}</Group>
    </form>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[250px_1fr]">
      <aside aria-label="Filters" className="hidden lg:block">{filters}{(n > 0 || state.q) && <button type="button" onClick={clearAll} className="mt-4 text-sm text-ink-3 underline underline-offset-4 hover:text-ink">Clear all filters</button>}</aside>
      {open && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setOpen(false)} aria-hidden="true" />
          <div ref={panel} id="filters" role="dialog" aria-modal="true" aria-label="Filters" className="absolute inset-y-0 left-0 flex w-full max-w-sm flex-col bg-surface animate-slide-in-left">
            <div className="flex items-center justify-between border-b border-line px-5 py-4"><p className="font-display text-xl">Filters</p><button type="button" data-close onClick={() => setOpen(false)} aria-label="Close filters" className="grid size-10 place-items-center rounded-full hover:bg-sand"><Icon name="close" size={20} /></button></div>
            <div className="flex-1 overflow-y-auto px-5">{filters}</div>
            <div className="flex gap-3 border-t border-line px-5 py-4"><Button variant="secondary" className="flex-1" onClick={clearAll} disabled={!n && !state.q}>Clear</Button><Button className="flex-1" onClick={() => setOpen(false)}>Show {totalText}</Button></div>
          </div>
        </div>
      )}

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-line pb-4">
          <button ref={opener} type="button" onClick={() => setOpen(true)} aria-controls="filters" aria-expanded={open} className="flex h-10 items-center gap-2 rounded-field border border-line-2 px-4 text-sm hover:border-ink lg:hidden">
            <Icon name="sliders" size={17} />Filters{n > 0 && <span className="grid size-5 place-items-center rounded-full bg-ink text-[11px] text-white">{n}</span>}
          </button>
          <p className="text-sm text-ink-3" role="status" aria-live="polite">{first ? totalText : ""}</p>
          <label className="ml-auto flex items-center gap-2 text-sm text-ink-3">Sort
            <span className="relative">
              <select value={state.sort} onChange={(e) => set({ sort: e.target.value })} className="h-10 appearance-none rounded-field border border-line-2 bg-surface pl-3 pr-9 text-sm text-ink focus:border-ink focus:outline-none">
                {sortsFor(hasSales).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <Icon name="chevD" size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
            </span>
          </label>
        </div>
        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-4">
            {chips.map(([k, v, l]) => <button key={k + v} type="button" onClick={() => removeChip(k, v)} aria-label={`Remove filter: ${l}`} className="flex items-center gap-1.5 rounded-full border border-line-2 bg-surface px-3 py-1.5 text-[13px] text-ink-2 hover:border-ink">{l}<Icon name="close" size={13} /></button>)}
            {chips.length > 1 && <button type="button" onClick={clearAll} className="px-2 text-[13px] text-ink-3 underline underline-offset-4 hover:text-ink">Clear all</button>}
          </div>
        )}
        <div className={cn("pt-8 transition-opacity", pending && "opacity-50")} aria-busy={pending}>
          {error ? (
            <EmptyState icon="alert" title="The toys could not be loaded" text={error}><Button onClick={() => router.refresh()}>Try again</Button></EmptyState>
          ) : items.length ? (
            <ProductGrid items={items} eagerCount={4} className="md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4" />
          ) : (
            <EmptyState icon="search" title="No toys found" text="Try another search or remove some filters.">
              {n || state.q ? <Button onClick={clearAll}>Clear filters</Button> : <ButtonLink href="/shop">Show all toys</ButtonLink>}
            </EmptyState>
          )}
        </div>
        {pages > 1 && (
          <nav aria-label="Pages" className="mt-14 flex flex-wrap items-center justify-center gap-1.5">
            {page > 1 && <a href={pageHref(page - 1)} rel="prev" className="flex h-10 items-center gap-1 rounded-field px-3 text-sm hover:bg-sand"><Icon name="chevL" size={16} />Previous</a>}
            {Array.from({ length: pages }, (_, i) => i + 1).filter((x) => x === 1 || x === pages || Math.abs(x - page) <= 1).map((x, i, arr) => (
              <span key={x} className="flex items-center gap-1.5">
                {i > 0 && x - arr[i - 1] > 1 && <span className="px-1 text-ink-4">…</span>}
                <a href={pageHref(x)} aria-current={x === page ? "page" : undefined} className={cn("grid size-10 place-items-center rounded-field text-sm tabular-nums", x === page ? "bg-ink text-white" : "hover:bg-sand")}>{x}</a>
              </span>
            ))}
            {page < pages && <a href={pageHref(page + 1)} rel="next" className="flex h-10 items-center gap-1 rounded-field px-3 text-sm hover:bg-sand">Next<Icon name="chevR" size={16} /></a>}
          </nav>
        )}
        {pages > 1 && <p className="mt-3 text-center text-[13px] text-ink-3">Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}</p>}
      </div>
    </div>
  );
}
