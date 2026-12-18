"use client";
// Site header. Phones: menu, logo, search, wishlist and bag, with the search field below. Computers: logo, a wide
// search field, account, wishlist and bag; then the main menu with the "Shop" mega menu. There is no extra category
// strip: categories live in the mega menu (computers) and the menu drawer (phones).
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useLists } from "@/lib/lists";
import { SITE } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/components/ui/primitives";
import { SearchBox } from "./SearchBox";
import { MegaMenu } from "./MegaMenu";

const Count = ({ n, tone = "coral" }: { n: number; tone?: "coral" | "cobalt" }) => (n > 0
  ? <span className={cn("absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold tabular-nums ring-2 ring-canvas", tone === "coral" ? "bg-coral text-ink" : "bg-sun text-ink")}>{n > 99 ? "99+" : n}</span>
  : null);

export function navFor(boot: { hasSales: boolean; hasOffers?: boolean; brands?: unknown[] }) {
  return SITE.mainNav.filter((n) => (!n.needsSales || boot.hasSales) && (!n.needsBrands || (boot.brands && boot.brands.length > 0)) && (!n.needsSale || boot.hasOffers));
}

export function Header() {
  const { boot, count, openCart, openMenu, menuOpen, bumpKey, ready } = useStore();
  const { wish, wishReady } = useLists();
  const [scrolled, setScrolled] = useState(false);
  const bag = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!bumpKey || !bag.current?.animate) return;
    bag.current.animate([{ transform: "scale(1)" }, { transform: "scale(1.15) rotate(-6deg)" }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(.34,1.56,.64,1)" });
  }, [bumpKey]);

  const nav = navFor(boot);
  const wishN = wishReady ? wish.length : 0; const bagN = ready ? count : 0;
  const iconBtn = "relative grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-cobalt-soft hover:text-cobalt";

  return (
    <header className={cn("sticky top-0 z-50 bg-canvas/95 backdrop-blur-md transition-shadow supports-[backdrop-filter]:bg-canvas/85", scrolled && "shadow-[0_8px_30px_-18px_rgb(20_26_58/0.35)]")}>
      <div className="container-page flex h-[68px] items-center gap-2 lg:h-[84px] lg:gap-8">
        <button type="button" onClick={openMenu} aria-haspopup="dialog" aria-expanded={menuOpen} aria-controls="shopmenu" aria-label="Open menu" className={cn(iconBtn, "-ml-2 lg:hidden")}><Icon name="menu" size={22} /></button>
        <a href="/" aria-label={`${boot.settings.storeName} home`} className="mr-auto shrink-0 transition-transform hover:-rotate-2 lg:mr-0"><Logo className="h-7 lg:h-9" eyesMove /></a>
        <SearchBox className="hidden flex-1 lg:block lg:max-w-2xl" idPrefix="q" />
        <div className="flex items-center gap-0.5 lg:ml-auto lg:gap-1">
          <a href="/account" aria-label="My account" title="My account" className={cn(iconBtn, "hidden sm:grid")}><Icon name="user" size={22} /></a>
          <a href="/wishlist" aria-label={`Wishlist${wishN ? `, ${wishN} toy${wishN === 1 ? "" : "s"}` : ""}`} title="Wishlist" className={iconBtn}><Icon name="heart" size={22} /><Count n={wishN} tone="cobalt" /></a>
          <button ref={bag} type="button" onClick={openCart} aria-label={`Bag${bagN ? `, ${bagN} item${bagN === 1 ? "" : "s"}` : ""}`} title="Bag"
            className="relative ml-1 flex h-11 items-center gap-2 rounded-full bg-cobalt pl-3.5 pr-4 text-sm font-semibold text-white shadow-brand transition-colors hover:bg-cobalt-deep">
            <Icon name="bag" size={20} /><span className="hidden sm:inline">Bag</span><Count n={bagN} />
          </button>
        </div>
      </div>
      <div className="container-page pb-3 lg:hidden"><SearchBox idPrefix="qm" /></div>
      <nav aria-label="Main" className="relative hidden border-y border-line/80 lg:block">
        <div className="container-page flex items-center gap-1">
          {nav.map((n) => n.mega ? <MegaMenu key={n.label} label={n.label} /> : (
            <a key={n.label} href={n.href} className={cn("flex h-12 items-center rounded-full px-4 text-[15px] font-semibold transition-colors hover:text-cobalt", n.label === "Offers" ? "text-coral-ink" : "text-ink-2")}>{n.label}</a>
          ))}
          <a href="/track-order" className="ml-auto flex h-12 items-center gap-2 text-sm font-medium text-ink-3 hover:text-cobalt"><Icon name="truck" size={17} />Track an order</a>
        </div>
      </nav>
    </header>
  );
}
