"use client";
// "Categories" in the main menu: a panel with every category and its types, curated collections and shopping by age.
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

  return (
    <div ref={wrap} onMouseEnter={enter} onMouseLeave={leave} className="static">
      <button ref={btn} type="button" aria-expanded={open} aria-controls="mega-menu" onClick={() => setOpen((o) => !o)}
        className={cn("flex h-12 items-center gap-1 text-sm transition-colors", open ? "text-ink" : "text-ink-2 hover:text-ink")}>
        {label}<Icon name="chevD" size={14} className={cn("transition-transform", open && "rotate-180")} />
      </button>
      <div id="mega-menu" hidden={!open} className="absolute inset-x-0 top-full z-[60] border-y border-line bg-surface shadow-pop animate-fade-in">
        <div className="container-page grid max-h-[calc(100vh-180px)] grid-cols-[1fr_260px] gap-10 overflow-y-auto py-8">
          <ul className="grid grid-cols-3 gap-x-8 gap-y-7 xl:grid-cols-4">
            {cats.map((c) => (
              <li key={c.slug}>
                <a href={url.category(c.slug)} className="font-display text-[17px] text-ink hover:text-berry">{c.name}</a>
                {c.subs && c.subs.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {c.subs.slice(0, 4).map((x) => <li key={x.slug}><a href={`${url.category(c.slug)}?sub=${encodeURIComponent(x.slug)}`} className="text-[13px] text-ink-3 hover:text-ink">{x.name}</a></li>)}
                    {c.subs.length > 4 && <li><a href={url.category(c.slug)} className="text-[13px] text-ink-2 underline underline-offset-4 decoration-line-2 hover:decoration-ink">All {c.count}</a></li>}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <div className="space-y-8 border-l border-line pl-8">
            <div>
              <p className="eyebrow mb-3">Collections</p>
              <ul className="space-y-2">{SITE.collections.map((x) => <li key={x.href}><a href={x.href} className="text-sm text-ink-2 hover:text-ink">{x.label}</a></li>)}</ul>
            </div>
            <div>
              <p className="eyebrow mb-3">Shop by age</p>
              <ul className="grid grid-cols-2 gap-2">
                {AGES.map((a) => <li key={a.id}><a href={`/shop?age=${encodeURIComponent(a.id)}`} className="block rounded-media border border-line px-3 py-2 text-center text-[13px] text-ink-2 hover:border-ink hover:text-ink">{a.id === "9+" ? "9+ years" : `${a.id.replace("-", "–")} yrs`}</a></li>)}
              </ul>
            </div>
            <a href="/shop?type=new&sort=new" className="group block rounded-card bg-sand p-5">
              <p className="eyebrow mb-2">Just in</p>
              <p className="font-display text-xl leading-snug text-ink">New arrivals</p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-ink-2 group-hover:text-ink">Shop the latest <Icon name="arrowR" size={14} /></span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
