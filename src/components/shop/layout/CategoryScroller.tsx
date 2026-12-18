"use client";
// Horizontal category bar under the header.
//  • Touch: swipe sideways (native scrolling, snaps to categories).
//  • Trackpad: sideways gestures scroll it natively. Mouse wheel: an up/down wheel scrolls it sideways while the pointer
//    is on the bar – but only while there is more to see in that direction, so the page scrolls normally at the ends.
//  • Arrows (computers): shown only on the side where there is more to see; each click moves by most of a screen.
//  • The current category is marked (aria-current) and brought into view.
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { url } from "@/lib/addresses";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/components/ui/primitives";

export function CategoryScroller() {
  const { boot } = useStore();
  const path = usePathname();
  const params = useSearchParams();
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const current = path.startsWith("/category/") ? decodeURIComponent(path.split("/")[2] || "") : path === "/shop" && !params.toString() ? "" : null;
  const items = [{ slug: "", name: "All toys" }, ...boot.categories.map((c) => ({ slug: c.slug, name: c.name }))];

  const measure = useCallback(() => {
    const el = track.current; if (!el) return;
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = track.current; if (!el) return;
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    // vertical mouse wheel → sideways, only while the bar can still move that way
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const canLeft = el.scrollLeft > 0; const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      if ((e.deltaY > 0 && canRight) || (e.deltaY < 0 && canLeft)) { e.preventDefault(); el.scrollLeft += e.deltaY; }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener("scroll", measure); el.removeEventListener("wheel", onWheel); };
  }, [measure]);

  // bring the current category into view
  useEffect(() => {
    const el = track.current; if (!el) return;
    const a = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (a) el.scrollTo({ left: Math.max(0, a.offsetLeft - 48) });
    measure();
  }, [current, measure]);

  const go = (dir: 1 | -1) => { const el = track.current; if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" }); };

  return (
    <nav aria-label="Categories" className="border-b border-line bg-canvas">
      <div className="container-page relative flex items-center">
        <button type="button" onClick={() => go(-1)} aria-label="Scroll categories left" tabIndex={-1}
          className={cn("absolute left-2 z-10 hidden size-8 place-items-center rounded-full border border-line bg-surface shadow-lift transition-opacity hover:border-ink sm:left-4 md:grid lg:left-6", !edges.left && "pointer-events-none opacity-0")}>
          <Icon name="chevL" size={16} />
        </button>
        <ul ref={track} className="no-scrollbar flex flex-1 snap-x snap-proximity gap-1 overflow-x-auto scroll-smooth py-2.5 md:px-8 md:scroll-px-8"
          style={{ maskImage: `linear-gradient(90deg, ${edges.left ? "transparent, #000 40px" : "#000, #000"}, ${edges.right ? "#000 calc(100% - 40px), transparent" : "#000, #000"})` }}>
          {items.map((c) => {
            const on = current !== null && current === c.slug;
            return (
              <li key={c.slug || "all"} className="snap-start">
                <a href={c.slug ? url.category(c.slug) : "/shop"} aria-current={on ? "page" : undefined}
                  className={cn("block whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] transition-colors", on ? "bg-ink text-white" : "text-ink-2 hover:bg-sand hover:text-ink")}>
                  {c.name}
                </a>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={() => go(1)} aria-label="Scroll categories right" tabIndex={-1}
          className={cn("absolute right-2 z-10 hidden size-8 place-items-center rounded-full border border-line bg-surface shadow-lift transition-opacity hover:border-ink sm:right-4 md:grid lg:right-6", !edges.right && "pointer-events-none opacity-0")}>
          <Icon name="chevR" size={16} />
        </button>
      </div>
    </nav>
  );
}
