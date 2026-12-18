"use client";
// Phone and tablet menu (left panel): main links, every category opening to its types, shopping by age, help.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { url } from "@/lib/addresses";
import { AGES } from "@/lib/format";
import { Drawer } from "@/components/ui/Drawer";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/components/ui/primitives";
import { AGE_STYLE, tint, tintFor } from "@/lib/brand";
import { navFor } from "./Header";
import { ToyArt } from "@/components/shop/product/ProductImage";

export function MobileMenu() {
  const { boot, menuOpen, closeMenu } = useStore();
  const path = usePathname();
  const here = path.startsWith("/category/") ? decodeURIComponent(path.split("/")[2] || "") : "";
  const [openCat, setOpenCat] = useState(here);
  useEffect(() => { setOpenCat(here); }, [here]);
  useEffect(() => { closeMenu(); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  const nav = navFor(boot).filter((n) => !n.mega);
  const onClick = (e: React.MouseEvent) => { if ((e.target as Element).closest("a")) closeMenu(); };

  return (
    <Drawer id="shopmenu" open={menuOpen} onClose={closeMenu} side="left" label="Menu" width="max-w-[380px]" title={<Logo className="h-7" />}>
      <div onClick={onClick} className="px-5 pb-10">
        <a href="/gift-finder" className="mt-1 flex items-center justify-between rounded-card bg-cobalt px-5 py-4 text-white">
          <span><span className="block text-xs font-bold uppercase tracking-[0.14em] text-sun">Gift finder</span><span className="font-display text-lg font-bold">Find the perfect gift</span></span><Icon name="arrowR" size={20} />
        </a>
        <ul className="mt-4 grid grid-cols-2 gap-2">
          <li className="col-span-2"><a href="/shop" className="flex items-center justify-between rounded-2xl bg-surface px-4 py-3 font-semibold shadow-lift">Shop all toys<Icon name="chevR" size={16} className="text-ink-4" /></a></li>
          {nav.map((n) => <li key={n.label}><a href={n.href} className={cn("block rounded-2xl bg-surface px-4 py-3 text-[15px] font-semibold shadow-lift", n.label === "Offers" && "text-coral-ink")}>{n.label}</a></li>)}
        </ul>
        <p className="eyebrow mb-3 mt-7">Categories</p>
        <ul className="space-y-1.5">
          {boot.categories.filter((c) => c.count > 0).map((c, i) => {
            const isOpen = openCat === c.slug; const subs = c.subs || []; const t = tintFor(c.slug); const img = c.image || c.cover?.small;
            return (
              <li key={c.slug} className="rounded-2xl bg-surface">
                <div className="flex items-center gap-3 p-2 pr-1">
                  <span className={cn("grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl", t.bg)}>{img ? <img src={img} alt="" className="size-full object-cover" loading="lazy" /> : <ToyArt art={c.art} className="p-1.5" />}</span>
                  <a href={url.category(c.slug)} aria-current={here === c.slug ? "page" : undefined} className={cn("flex-1 text-[15px] font-semibold", here === c.slug && "text-cobalt")}>{c.name} <span className="text-[13px] font-normal text-ink-4">{c.count}</span></a>
                  {subs.length > 0 && (
                    <button type="button" aria-expanded={isOpen} aria-controls={`mm-sub-${i}`} aria-label={`Types in ${c.name}`} onClick={() => setOpenCat(isOpen ? "" : c.slug)} className="grid size-10 place-items-center rounded-full hover:bg-sand">
                      <Icon name="chevD" size={16} className={cn("transition-transform", isOpen && "rotate-180")} />
                    </button>
                  )}
                </div>
                {subs.length > 0 && (
                  <ul id={`mm-sub-${i}`} hidden={!isOpen} className="pb-3 pl-[68px] pr-3">
                    <li><a href={url.category(c.slug)} className="block py-1.5 text-sm font-medium text-cobalt">All {c.name}</a></li>
                    {subs.map((x) => <li key={x.slug}><a href={`${url.category(c.slug)}?sub=${encodeURIComponent(x.slug)}`} className="block py-1.5 text-sm text-ink-2">{x.name}</a></li>)}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        <p className="eyebrow mb-3 mt-7">Shop by age</p>
        <div className="grid grid-cols-2 gap-2">
          {AGES.map((a) => { const st = AGE_STYLE[a.id]; return <a key={a.id} href={`/shop?age=${encodeURIComponent(a.id)}`} className={cn("rounded-2xl px-4 py-3 text-sm font-bold", st.tint.bg, st.tint.text)}>{st.title}</a>; })}
        </div>
        <ul className="mt-7 space-y-3 border-t border-line pt-6 text-sm font-medium text-ink-2">
          <li><a href="/account" className="flex items-center gap-3"><Icon name="user" size={18} />My account</a></li>
          <li><a href="/track-order" className="flex items-center gap-3"><Icon name="truck" size={18} />Track an order</a></li>
          <li><a href="/contact" className="flex items-center gap-3"><Icon name="mail" size={18} />Contact us</a></li>
        </ul>
      </div>
    </Drawer>
  );
}
