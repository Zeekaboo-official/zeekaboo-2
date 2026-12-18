"use client";
// "Frequently bought together": only shown when real orders had this toy together with others (worked out on the
// server from orders that were not cancelled). Toys with options are linked rather than added directly.
import { useState } from "react";
import type { Product } from "@/lib/types";
import { rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import { useStore } from "@/lib/store";
import { Icon } from "@/components/ui/Icon";
import { Button, cn } from "@/components/ui/primitives";
import { ProductImage } from "./ProductImage";

export function BoughtTogether({ p, items }: { p: Product; items: Product[] }) {
  const { add, toast } = useStore();
  const all = [p, ...items].filter((x) => x.stock > 0 && !x.variants);
  const [on, setOn] = useState<number[]>(all.map((x) => x.id));
  if (all.length < 2 || all[0].id !== p.id) return null;
  const chosen = all.filter((x) => on.includes(x.id));
  return (
    <section aria-labelledby="fbtH" className="rounded-card border border-line bg-surface p-6 md:p-8">
      <h2 id="fbtH" className="text-2xl">Frequently bought together</h2>
      <div className="mt-6 flex flex-wrap items-stretch gap-3">
        {all.map((x, i) => (
          <div key={x.id} className="flex items-center gap-3">
            {i > 0 && <Icon name="plus" size={16} className="text-ink-4" />}
            <label className={cn("flex w-40 cursor-pointer flex-col gap-2 rounded-card border p-3 transition-colors", on.includes(x.id) ? "border-ink" : "border-line")}>
              <span className="relative aspect-square overflow-hidden rounded-media bg-sand">
                <ProductImage image={x.images[0]} alt={x.name} artName={x.art} label={false} sizes="160px" />
                <input type="checkbox" checked={on.includes(x.id)} onChange={() => setOn(on.includes(x.id) ? on.filter((y) => y !== x.id) : [...on, x.id])} className="absolute left-2 top-2 size-[18px] accent-cobalt" aria-label={`Include ${x.name}`} />
              </span>
              <span className="line-clamp-2 text-[13px] leading-snug">{i === 0 ? <><b className="font-medium">This toy:</b> {x.name}</> : <a href={url.product(x.slug)} className="hover:underline">{x.name}</a>}</span>
              <span className="text-sm font-semibold tabular-nums">{rs(x.price)}</span>
            </label>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <p className="text-sm text-ink-2">Total for {chosen.length}: <b className="text-base font-semibold tabular-nums text-ink">{rs(chosen.reduce((s, x) => s + x.price, 0))}</b></p>
        <Button disabled={!chosen.length} onClick={() => { chosen.forEach((x) => add(x, 1)); toast(`${chosen.length} toy${chosen.length === 1 ? "" : "s"} added to your bag`); }}>Add {chosen.length === all.length ? "all" : "selected"} to bag</Button>
      </div>
    </section>
  );
}
