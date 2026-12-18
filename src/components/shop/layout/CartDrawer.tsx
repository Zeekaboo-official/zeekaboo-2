"use client";
// The bag (right panel): toys with option, quantity +/–, remove, subtotal, progress to free delivery, checkout.
// Prices shown here are the ones saved when the toy was added; checkout always recalculates them on the server.
import { useStore } from "@/lib/store";
import { rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import { Drawer } from "@/components/ui/Drawer";
import { Icon } from "@/components/ui/Icon";
import { ButtonLink, buttonClass } from "@/components/ui/primitives";
import { ToyArt } from "@/components/shop/product/ProductImage";

export function CartDrawer() {
  const { boot, lines, count, subtotal, cartOpen, closeCart, setQty } = useStore();
  const freeOver = Number(boot.settings.delivery.freeOver) || 0;
  const left = freeOver ? Math.max(0, freeOver - subtotal) : 0;

  return (
    <Drawer id="cart" open={cartOpen} onClose={closeCart} label="Bag"
      title={<p className="font-display text-xl">Your bag {count > 0 && <span className="font-sans text-sm text-ink-3">({count})</span>}</p>}
      footer={lines.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-baseline justify-between"><span className="text-sm text-ink-2">Subtotal</span><span className="text-lg font-semibold tabular-nums">{rs(subtotal)}</span></div>
          <p className="text-xs text-ink-3">Delivery and any discount code are added at checkout.</p>
          <ButtonLink href="/checkout" size="lg" className="w-full">Checkout</ButtonLink>
          <button type="button" onClick={closeCart} className={buttonClass("ghost", "md", "w-full")}>Continue shopping</button>
        </div>
      ) : undefined}>
      {lines.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <span className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-sand"><Icon name="bag" size={24} /></span>
          <p className="font-display text-xl">Your bag is empty</p>
          <p className="mt-2 text-sm text-ink-3">Find something they&apos;ll love.</p>
          <ButtonLink href="/shop" className="mt-6">Shop all toys</ButtonLink>
        </div>
      ) : (
        <>
          {freeOver > 0 && (
            <div className="border-b border-line px-5 py-4">
              <p className="text-[13px] text-ink-2">{left > 0 ? <>Add <b className="font-semibold">{rs(left)}</b> more for free delivery</> : <>You have <b className="font-semibold">free delivery</b></>}</p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-sage transition-[width]" style={{ width: `${Math.min(100, (subtotal / freeOver) * 100)}%` }} /></div>
            </div>
          )}
          <ul className="divide-y divide-line px-5">
            {lines.map((l) => (
              <li key={l.key} className="flex gap-4 py-5">
                <a href={url.product(l.slug)} className="size-20 shrink-0 overflow-hidden rounded-media bg-sand">
                  {l.image ? <img src={l.image} alt="" width={80} height={80} className="size-full object-cover" /> : <ToyArt art={l.art} className="p-2" />}
                </a>
                <div className="min-w-0 flex-1">
                  <a href={url.product(l.slug)} className="line-clamp-2 text-sm font-medium leading-snug hover:underline">{l.name}</a>
                  {l.variantName && <p className="mt-0.5 text-xs text-ink-3">{l.variantName}</p>}
                  <p className="mt-1 text-sm tabular-nums text-ink-2">{rs(l.price)}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex h-9 items-center rounded-field border border-line" role="group" aria-label={`Quantity of ${l.name}`}>
                      <button type="button" onClick={() => setQty(l.key, l.qty - 1)} aria-label="One less" className="grid h-full w-9 place-items-center hover:bg-sand"><Icon name="minus" size={14} /></button>
                      <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">{l.qty}</span>
                      <button type="button" onClick={() => setQty(l.key, l.qty + 1)} disabled={l.qty >= Math.min(l.stock, 99)} aria-label="One more" className="grid h-full w-9 place-items-center hover:bg-sand disabled:text-ink-4"><Icon name="plus" size={14} /></button>
                    </div>
                    <button type="button" onClick={() => setQty(l.key, 0)} className="text-xs text-ink-3 underline underline-offset-4 hover:text-ink">Remove</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Drawer>
  );
}
