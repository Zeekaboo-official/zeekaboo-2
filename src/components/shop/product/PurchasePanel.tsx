"use client";
// Product page buying area: option choice (colour, size… – each with its own price and stock), price and savings,
// availability, quantity (limited to what is in stock), Add to bag, Buy now (straight to checkout), save to wishlist
// and compare. The server checks price and stock again at checkout; nothing here is trusted on its own.
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product, VariantOption } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useLists } from "@/lib/lists";
import { onSale, percentOff, rs } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { Button, Price, cn } from "@/components/ui/primitives";
import { WishButton } from "./WishButton";

export function PurchasePanel({ p, lowStock }: { p: Product; lowStock: number }) {
  const { add, buyNow, toast } = useStore();
  const { isCompared, toggleCompare } = useLists();
  const router = useRouter();
  const options = (p.variantOptions || []).filter((v) => v.active);
  const hasOptions = options.length > 0;
  const firstInStock = options.find((v) => v.stock > 0) || null;
  const [chosen, setChosen] = useState<VariantOption | null>(options.length === 1 ? options[0] : null);
  const [qty, setQty] = useState(1);
  const [needChoice, setNeedChoice] = useState(false);

  const price = chosen ? chosen.price : hasOptions ? Math.min(...options.map((o) => o.price)) : p.price;
  const compare = chosen ? chosen.compare_at : hasOptions ? null : p.compare_at;
  const stock = chosen ? chosen.stock : hasOptions ? options.reduce((s, o) => s + o.stock, 0) : p.stock;
  const out = stock <= 0;
  const low = !out && stock <= lowStock;
  const max = Math.max(1, Math.min(stock, 99));
  const label = p.variants?.label || "Option";
  const choice = chosen ? { id: chosen.id, name: chosen.name, price: chosen.price, stock: chosen.stock } : null;
  const ready = () => { if (hasOptions && !chosen) { setNeedChoice(true); toast(`Please choose a ${label.toLowerCase()}`); return false; } return true; };

  return (
    <div className="space-y-6">
      <div>
        <Price price={price} compare_at={compare} from={hasOptions && !chosen && options.some((o) => o.price !== price)} size="lg" />
        {onSale({ price, compare_at: compare }) && <p className="mt-1 text-sm text-berry">You save {rs((compare as number) - price)} ({percentOff({ price, compare_at: compare })}%)</p>}
        <p className={cn("mt-3 flex items-center gap-2 text-sm", out ? "text-danger" : low ? "text-[#7a5715]" : "text-sage")}>
          <span className={cn("size-2 rounded-full", out ? "bg-danger" : low ? "bg-honey" : "bg-sage")} aria-hidden="true" />
          {out ? (hasOptions && !chosen && firstInStock ? "Some options in stock" : "Out of stock") : low ? `Only ${stock} left` : "In stock, ready to ship"}
        </p>
      </div>

      {hasOptions && (
        <fieldset>
          <legend className="mb-2.5 text-sm text-ink-2">{label}: <span className="font-medium text-ink">{chosen ? chosen.name : "choose one"}</span></legend>
          <div className="flex flex-wrap gap-2">
            {options.map((o) => (
              <button key={o.id} type="button" onClick={() => { setChosen(o); setNeedChoice(false); setQty(1); }} aria-pressed={chosen?.id === o.id} disabled={o.stock <= 0}
                className={cn("min-w-14 rounded-field border px-4 py-2.5 text-sm transition-colors", chosen?.id === o.id ? "border-ink bg-ink text-white" : "border-line-2 bg-surface hover:border-ink",
                  o.stock <= 0 && "cursor-not-allowed text-ink-4 line-through decoration-ink-4 hover:border-line-2")}
                aria-label={`${o.name}${o.price !== p.price ? `, ${rs(o.price)}` : ""}${o.stock <= 0 ? ", out of stock" : ""}`}>
                {o.name}
              </button>
            ))}
          </div>
          {needChoice && <p className="mt-2 text-[13px] text-danger" role="alert">Please choose a {label.toLowerCase()}.</p>}
        </fieldset>
      )}

      {!out || (hasOptions && !chosen) ? (
        <div className="space-y-3">
          <div className="flex gap-3">
            <div className="flex h-12 items-center rounded-field border border-line-2" role="group" aria-label="Quantity">
              <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1} aria-label="One less" className="grid h-full w-11 place-items-center hover:bg-sand disabled:text-ink-4"><Icon name="minus" size={16} /></button>
              <span className="w-8 text-center tabular-nums" aria-live="polite">{qty}</span>
              <button type="button" onClick={() => { if (qty >= max) toast(`Only ${stock} in stock`); setQty(Math.min(max, qty + 1)); }} aria-label="One more" className="grid h-full w-11 place-items-center hover:bg-sand"><Icon name="plus" size={16} /></button>
            </div>
            <Button size="lg" className="flex-1" onClick={() => { if (ready()) add(p, qty, choice); }}>Add to bag</Button>
          </div>
          <Button size="lg" variant="secondary" className="w-full" onClick={() => { if (!ready()) return; buyNow(p, qty, choice); router.push("/checkout"); }}>Buy now</Button>
        </div>
      ) : (
        <p className="rounded-field bg-sand px-4 py-3 text-sm text-ink-2">This toy is sold out right now. Save it to your wishlist and check back soon.</p>
      )}

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <WishButton p={p} withText className="flex items-center gap-2 text-ink-2 hover:text-ink aria-pressed:text-berry" />
        <button type="button" onClick={() => toggleCompare(p)} aria-pressed={isCompared(p.id)} className="flex items-center gap-2 text-ink-2 hover:text-ink aria-pressed:text-ink">
          <Icon name="compare" size={19} />{isCompared(p.id) ? "In comparison" : "Compare"}
        </button>
      </div>
    </div>
  );
}
