"use client";
// Site header. Phones: menu, logo, wishlist and bag on a bar that stays at the top; search and the category bar
// below. Computers: logo, search and account / wishlist / bag; then the main menu (with the Categories mega menu);
// then the category bar.
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useLists } from "@/lib/lists";
import { SITE } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/components/ui/primitives";
import { SearchBox } from "./SearchBox";
import { MegaMenu } from "./MegaMenu";
import { CategoryScroller } from "./CategoryScroller";

const Count = ({ n }: { n: number }) => (n > 0 ? <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[10px] font-semibold tabular-nums text-white">{n > 99 ? "99+" : n}</span> : null);

export function Header() {
  const { boot, count, openCart, openMenu, menuOpen, bumpKey, ready } = useStore();
  const { wish, wishReady } = useLists();
  const [scrolled, setScrolled] = useState(false);
  const bag = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!bumpKey || !bag.current?.animate) return;
    bag.current.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
  }, [bumpKey]);

  const nav = SITE.mainNav.filter((n) => (!n.needsSales || boot.hasSales) && (!n.needsBrands || (boot.brands && boot.brands.length > 0)));
  const wishN = wishReady ? wish.length : 0; const bagN = ready ? count : 0;

  return (
    <>
      <header className={cn("sticky top-0 z-50 border-b bg-canvas/95 backdrop-blur-md transition-shadow supports-[backdrop-filter]:bg-canvas/85", scrolled ? "border-line shadow-[0_1px_12px_rgb(30_27_24/0.06)]" : "border-transparent")}>
        <div className="container-page flex h-16 items-center gap-3 lg:h-[72px] lg:gap-8">
          <button type="button" onClick={openMenu} aria-haspopup="dialog" aria-expanded={menuOpen} aria-controls="shopmenu" aria-label="Open menu"
            className="-ml-2 grid size-10 place-items-center rounded-full hover:bg-sand lg:hidden"><Icon name="menu" size={22} /></button>
          <a href="/" aria-label={`${boot.settings.storeName} home`} className="mr-auto lg:mr-0"><Logo className="text-[26px] lg:text-[30px]" /></a>
          <SearchBox className="hidden flex-1 lg:block lg:max-w-xl" idPrefix="q" />
          <div className="flex items-center gap-1 lg:ml-auto">
            <a href="/account" aria-label="My account" title="My account" className="hidden size-10 place-items-center rounded-full hover:bg-sand sm:grid"><Icon name="user" size={21} /></a>
            <a href="/wishlist" aria-label={`Wishlist${wishN ? `, ${wishN} toy${wishN === 1 ? "" : "s"}` : ""}`} title="Wishlist" className="relative grid size-10 place-items-center rounded-full hover:bg-sand"><Icon name="heart" size={21} /><Count n={wishN} /></a>
            <button ref={bag} type="button" onClick={openCart} aria-label={`Bag${bagN ? `, ${bagN} item${bagN === 1 ? "" : "s"}` : ""}`} title="Bag"
              className="relative grid size-10 place-items-center rounded-full hover:bg-sand"><Icon name="bag" size={21} /><Count n={bagN} /></button>
          </div>
        </div>
      </header>
      <div className="relative z-40 bg-canvas">
        <div className="container-page pb-3 lg:hidden"><SearchBox idPrefix="qm" /></div>
        <nav aria-label="Main" className="relative hidden border-t border-line lg:block">
          <div className="container-page flex items-center gap-8">
            {nav.map((n) => n.mega ? <MegaMenu key={n.label} label={n.label} /> : (
              <a key={n.label} href={n.href} className="flex h-12 items-center text-sm text-ink-2 transition-colors hover:text-ink">{n.label}</a>
            ))}
            <a href="/track-order" className="ml-auto flex h-12 items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink"><Icon name="truck" size={16} />Track an order</a>
          </div>
        </nav>
        <CategoryScroller />
      </div>
    </>
  );
}
