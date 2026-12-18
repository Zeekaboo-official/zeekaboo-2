"use client";
// Search with suggestions while typing (GET /api/search/suggest): up to 6 toys with photo and price, matching
// categories and brands, and "See all results". Keyboard: ↓ ↑ to move, Enter to open, Esc to close. Without
// JavaScript (or when nothing is chosen) the form simply opens /shop?q=….
import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import type { Suggestions } from "@/lib/types";
import { SITE } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/components/ui/primitives";
import { ToyArt } from "@/components/shop/product/ProductImage";

type Opt = { href: string; key: string; node: React.ReactNode };

export function SearchBox({ className, idPrefix = "q" }: { className?: string; idPrefix?: string }) {
  const id = useId();
  const path = usePathname(); const params = useSearchParams();
  const [q, setQ] = useState(path === "/shop" ? params.get("q") || "" : "");
  const [data, setData] = useState<Suggestions | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const cache = useRef(new Map<string, Suggestions>());
  const box = useRef<HTMLFormElement>(null);
  const term = q.trim();

  useEffect(() => { setQ(path === "/shop" ? params.get("q") || "" : ""); setOpen(false); }, [path, params]);
  useEffect(() => {
    if (term.length < 2) { setData(null); setLoading(false); return; }
    const hit = cache.current.get(term.toLowerCase());
    if (hit) { setData(hit); return; }
    let stale = false;
    setLoading(true);
    const t = setTimeout(() => {
      api<Suggestions>("/search/suggest?q=" + encodeURIComponent(term))
        .then((r) => { cache.current.set(term.toLowerCase(), r); if (!stale) { setData(r); setActive(-1); } })
        .catch(() => { if (!stale) setData(null); })
        .finally(() => { if (!stale) setLoading(false); });
    }, 180);
    return () => { stale = true; clearTimeout(t); };
  }, [term]);

  useEffect(() => {
    const onDown = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const opts: Opt[] = [];
  if (data && term.length >= 2) {
    data.products.forEach((p) => opts.push({
      key: "p" + p.slug, href: url.product(p.slug),
      node: <>
        <span className="size-12 shrink-0 overflow-hidden rounded-media bg-sand">{p.image ? <img src={p.image} alt="" width={48} height={48} loading="lazy" className="size-full object-cover" /> : <ToyArt art={p.art} className="p-1.5" />}</span>
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-ink">{p.name}</span>{p.category && <span className="block truncate text-xs text-ink-3">{p.category}</span>}</span>
        <span className="text-sm tabular-nums text-ink-2">{rs(p.price)}</span>
      </>,
    }));
    data.categories.forEach((c) => opts.push({ key: "c" + c.slug, href: url.category(c.slug), node: <><span className="eyebrow w-16">Category</span><span className="text-sm text-ink">{c.name}</span></> }));
    data.brands.forEach((b) => opts.push({ key: "b" + b.slug, href: url.brand(b.slug), node: <><span className="eyebrow w-16">Brand</span><span className="text-sm text-ink">{b.name}</span></> }));
    if (data.total > 0) opts.push({ key: "all", href: "/shop?q=" + encodeURIComponent(term), node: <span className="flex items-center gap-2 text-sm font-medium text-ink">See all {data.total} result{data.total === 1 ? "" : "s"} for “{term}” <Icon name="arrowR" size={16} /></span> });
  }
  const show = open && term.length >= 2 && (opts.length > 0 || (!loading && data !== null));

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(opts.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
    else if (e.key === "Escape") { if (open) { e.preventDefault(); setOpen(false); setActive(-1); } }
    else if (e.key === "Enter" && show && active >= 0 && opts[active]) { e.preventDefault(); window.location.assign(opts[active].href); }
  };
  const inputId = idPrefix;

  return (
    <form className={cn("relative", className)} role="search" action="/shop" method="get" ref={box} onSubmit={() => setOpen(false)}>
      <label className="sr-only" htmlFor={inputId}>Search toys</label>
      <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" />
      <input id={inputId} name="q" type="search" value={q} placeholder={SITE.searchPlaceholder} autoComplete="off" enterKeyHint="search"
        role="combobox" aria-autocomplete="list" aria-expanded={show} aria-controls={id + "-list"}
        aria-activedescendant={show && active >= 0 ? `${id}-o${active}` : undefined}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
        className="h-11 w-full rounded-full border border-line bg-sand/60 pl-11 pr-4 text-[15px] text-ink placeholder:text-ink-3 transition-colors hover:border-line-2 focus:border-ink focus:bg-surface focus:outline-none [&::-webkit-search-cancel-button]:hidden" />
      <div className={cn("absolute left-0 right-0 top-[calc(100%+8px)] z-[70] overflow-hidden rounded-card border border-line bg-surface shadow-pop animate-fade-in", !show && "hidden")}>
        <ul id={id + "-list"} role="listbox" aria-label="Search suggestions" className="max-h-[min(70vh,520px)] overflow-y-auto p-1.5">
          {opts.map((o, i) => (
            <li key={o.key} id={`${id}-o${i}`} role="option" aria-selected={i === active} className={cn(o.key === "all" && "mt-1 border-t border-line pt-1")}>
              <a href={o.href} tabIndex={-1} onMouseEnter={() => setActive(i)} className={cn("flex items-center gap-3 rounded-media px-3 py-2.5", i === active && "bg-sand")}>{o.node}</a>
            </li>
          ))}
        </ul>
        {opts.length === 0 && <p className="px-4 py-4 text-sm text-ink-3">No toys found for “{term}”. Try another word, like “car” or “puzzle”.</p>}
        <span className="sr-only" aria-live="polite">{show ? (data && data.total ? `${data.total} toys found` : "No toys found") : ""}</span>
      </div>
    </form>
  );
}
