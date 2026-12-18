"use client";
// A row of product cards. Phones and tablets: swipe sideways (snaps to cards). Computers: four across, with arrows
// when there are more than four.
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/components/ui/primitives";
import { ProductCard } from "@/components/shop/product/ProductCard";

export function ProductRail({ items, label }: { items: Product[]; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const el = track.current; if (!el) return;
    const m = () => setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    m(); el.addEventListener("scroll", m, { passive: true });
    const ro = new ResizeObserver(m); ro.observe(el);
    return () => { el.removeEventListener("scroll", m); ro.disconnect(); };
  }, []);
  const go = (dir: 1 | -1) => { const el = track.current; if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" }); };
  return (
    <div className="relative">
      <div ref={track} role="list" aria-label={label} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 sm:-mx-6 sm:gap-6 sm:px-6 lg:mx-0 lg:px-0">
        {items.map((p) => <div key={p.id} role="listitem" className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[calc(25%-18px)]"><ProductCard p={p} /></div>)}
      </div>
      {(edges.left || edges.right) && (
        <div className="mt-6 hidden justify-end gap-2 lg:flex">
          <button type="button" onClick={() => go(-1)} disabled={!edges.left} aria-label={`Previous ${label}`} className={cn("grid size-10 place-items-center rounded-full border border-line-2 hover:border-ink disabled:opacity-30")}><Icon name="chevL" size={18} /></button>
          <button type="button" onClick={() => go(1)} disabled={!edges.right} aria-label={`More ${label}`} className="grid size-10 place-items-center rounded-full border border-line-2 hover:border-ink disabled:opacity-30"><Icon name="chevR" size={18} /></button>
        </div>
      )}
    </div>
  );
}
