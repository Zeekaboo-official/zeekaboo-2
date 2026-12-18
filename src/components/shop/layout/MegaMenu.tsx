"use client";
// "Shop" in the main menu: every category (with its photo and top types), shopping by age, brands, collections and
// the gift finder.
// Opens with a click or Enter/Space (and on hover for mouse users); Escape, a click outside or leaving closes it.
// Every entry is a real link to a filtered list.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { url } from "@/lib/addresses";
import { AGES } from "@/lib/format";
import { SITE } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/components/ui/primitives";
import { BrandIcon } from "@/components/ui/Logo";
import { ToyArt } from "@/components/shop/product/ProductImage";
import { AGE_STYLE, tint, tintFor } from "@/lib/brand";

export function MegaMenu({ label }: { label: string }) {
  const { boot } = useStore();
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hoverable = useRef(false);

  useEffect(() => { hoverable.current = window.matchMedia("(hover: hover) and (pointer: fine)").matches; }, []);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    const onDown = (e: PointerEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey); document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open]);

  const enter = () => { if (!hoverable.current) return; clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(true), 120); };
  const leave = () => { if (!hoverable.current) return; clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 200); };
  const cats = boot.categories.filter((c) => c.count > 0);
  const brands = (boot.brands || []).slice(0, 8);
  const cols = SITE.collections.filter((c) => !c.needsSale || boot.hasOffers).slice(0, 5);
  return (
    <div ref={wrap} onMouseEnter={enter} onMouseLeave={leave} className="static">
      <button ref={btn} type="button" aria-expanded={open} aria-controls="mega-menu" onClick={() => setOpen((o) => !o)}
        className={cn("flex h-12 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold transition-colors", open ? "text-cobalt" : "text-ink-2 hover:text-cobalt")}>
        {label}<Icon name="chevD" size={15} className={cn("transition-transform", open && "rotate-180")} />
      </button>
      <div id="mega-menu" hidden={!open} className="absolute inset-x-0 top-full z-[60] border-b border-line bg-ivory shadow-pop animate-fade-in">
        <div className="container-page grid max-h-[calc(100vh-170px)] grid-cols-[minmax(0,1fr)_300px] gap-10 overflow-y-auto py-8">
          <div>
            <div className="mb-4 flex items-baseline justify-between"><p className="eyebrow">Shop by category</p><a href="/shop" className="text-sm font-semibold text-cobalt hover:underline">All toys →</a></div>
            <ul className="grid grid-cols-3 gap-x-6 gap-y-5 xl:grid-cols-4">
              {cats.map((c, i) => {
                const t = tintFor(c.slug); const img = c.image || c.cover?.small;
                return (
                  <li key={c.slug} className="min-w-0">
                    <a href={url.category(c.slug)} className="group flex items-center gap-3">
                      <span className={cn("grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl transition-transform group-hover:-rotate-3 group-hover:scale-105", t.bg)}>
                        {img ? <img src={img} alt="" className="size-full object-cover" loading="lazy" /> : <ToyArt art={c.art} className="p-2" />}
                      </span>
                      <span className="min-w-0"><span className="block truncate font-display text-[17px] font-bold text-ink group-hover:text-cobalt">{c.name}</span><span className="text-xs text-ink-3">{c.count} toys</span></span>
                    </a>
                    {c.subs && c.subs.length > 0 && (
                      <ul className="mt-2 space-y-1 pl-[68px]">
                        {c.subs.slice(0, 3).map((x) => <li key={x.slug}><a href={`${url.category(c.slug)}?sub=${encodeURIComponent(x.slug)}`} className="text-[13px] text-ink-3 hover:text-cobalt">{x.name}</a></li>)}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="mt-8 grid grid-cols-2 gap-8 border-t border-line pt-6">
              <div>
                <p className="eyebrow mb-3">Shop by age</p>
                <ul className="flex flex-wrap gap-2">
                  {AGES.map((a) => { const st = AGE_STYLE[a.id]; return <li key={a.id}><a href={`/shop?age=${encodeURIComponent(a.id)}`} className={cn("block rounded-full px-4 py-2 text-sm font-semibold transition-transform hover:-translate-y-0.5", st.tint.bg, st.tint.text)}>{st.title}</a></li>; })}
                </ul>
              </div>
              {brands.length > 0 && (
                <div>
                  <p className="eyebrow mb-3">Brands</p>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1.5">{brands.map((b) => <li key={b.slug}><a href={url.brand(b.slug)} className="text-sm text-ink-2 hover:text-cobalt">{b.name}</a></li>)}<li><a href="/brands" className="text-sm font-semibold text-cobalt">All brands →</a></li></ul>
                </div>
              )}
            </div>
          </div>
          <div className="space-y-5">
            <div>
              <p className="eyebrow mb-3">Collections</p>
              <ul className="space-y-1">{cols.map((x) => <li key={x.slug}><a href={`/collections/${x.slug}`} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm font-medium text-ink-2 hover:bg-cobalt-50 hover:text-cobalt"><span className={cn("size-2.5 rounded-full", tint(x.tint).solid)} />{x.title}</a></li>)}</ul>
            </div>
            <a href="/gift-finder" className="group relative block overflow-hidden rounded-card bg-cobalt p-6 text-white">
              <BrandIcon className="absolute -bottom-3 -right-3 size-24 rotate-[-8deg] transition-transform group-hover:rotate-0" bg="#FF6A55" edge="#FFC93C" />
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-sun">Not sure what to pick?</p>
              <p className="mt-2 max-w-[13rem] font-display text-2xl font-bold leading-tight">Find the perfect gift in 3 taps</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">Open the gift finder <Icon name="arrowR" size={15} /></span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
