"use client";
// Phone and tablet menu (left panel): main links, every category opening to its types, shopping by age, help.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { url } from "@/lib/addresses";
import { AGES } from "@/lib/format";
import { SITE } from "@/lib/site";
import { Drawer } from "@/components/ui/Drawer";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/components/ui/primitives";

export function MobileMenu() {
  const { boot, menuOpen, closeMenu } = useStore();
  const path = usePathname();
  const here = path.startsWith("/category/") ? decodeURIComponent(path.split("/")[2] || "") : "";
  const [openCat, setOpenCat] = useState(here);
  useEffect(() => { setOpenCat(here); }, [here]);
  useEffect(() => { closeMenu(); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  const nav = SITE.mainNav.filter((n) => !n.mega && (!n.needsSales || boot.hasSales) && (!n.needsBrands || (boot.brands && boot.brands.length > 0)));
  const onClick = (e: React.MouseEvent) => { if ((e.target as Element).closest("a")) closeMenu(); };

  return (
    <Drawer id="shopmenu" open={menuOpen} onClose={closeMenu} side="left" label="Menu" width="max-w-[380px]" title={<Logo className="text-2xl" />}>
      <div onClick={onClick} className="px-5 pb-10">
        <ul className="divide-y divide-line border-b border-line">
          {nav.map((n) => <li key={n.label}><a href={n.href} className="flex items-center justify-between py-3.5 text-[15px]">{n.label}<Icon name="chevR" size={16} className="text-ink-4" /></a></li>)}
        </ul>
        <p className="eyebrow mb-2 mt-7">Categories</p>
        <ul className="divide-y divide-line border-y border-line">
          {boot.categories.filter((c) => c.count > 0).map((c, i) => {
            const isOpen = openCat === c.slug;
            const subs = c.subs || [];
            return (
              <li key={c.slug}>
                <div className="flex items-center">
                  <a href={url.category(c.slug)} aria-current={here === c.slug ? "page" : undefined} className={cn("flex-1 py-3 text-[15px]", here === c.slug && "font-medium")}>{c.name} <span className="text-ink-4 text-[13px]">{c.count}</span></a>
                  {subs.length > 0 && (
                    <button type="button" aria-expanded={isOpen} aria-controls={`mm-sub-${i}`} aria-label={`Types in ${c.name}`} onClick={() => setOpenCat(isOpen ? "" : c.slug)} className="grid size-10 place-items-center rounded-full hover:bg-sand">
                      <Icon name="chevD" size={16} className={cn("transition-transform", isOpen && "rotate-180")} />
                    </button>
                  )}
                </div>
                {subs.length > 0 && (
                  <ul id={`mm-sub-${i}`} hidden={!isOpen} className="pb-3 pl-3">
                    <li><a href={url.category(c.slug)} className="block py-1.5 text-sm text-ink-2">All {c.name}</a></li>
                    {subs.map((x) => <li key={x.slug}><a href={`${url.category(c.slug)}?sub=${encodeURIComponent(x.slug)}`} className="block py-1.5 text-sm text-ink-3">{x.name}</a></li>)}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        <p className="eyebrow mb-3 mt-7">Shop by age</p>
        <div className="grid grid-cols-2 gap-2">
          {AGES.map((a) => <a key={a.id} href={`/shop?age=${encodeURIComponent(a.id)}`} className="rounded-media border border-line px-3 py-2.5 text-center text-sm">{a.id === "9+" ? "9+ years" : `${a.id.replace("-", "–")} years`}</a>)}
        </div>
        <ul className="mt-7 space-y-3 text-sm text-ink-2">
          <li><a href="/account" className="flex items-center gap-3"><Icon name="user" size={18} />My account</a></li>
          <li><a href="/track-order" className="flex items-center gap-3"><Icon name="truck" size={18} />Track an order</a></li>
          <li><a href="/contact" className="flex items-center gap-3"><Icon name="mail" size={18} />Contact us</a></li>
        </ul>
      </div>
    </Drawer>
  );
}
