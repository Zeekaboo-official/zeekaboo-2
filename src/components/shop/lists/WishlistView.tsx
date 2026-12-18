"use client";
// Wishlist page: the saved toys (live prices and stock), "Add all to bag", and a note on where the list is kept.
import { useEffect, useState } from "react";
import type { Product, ProductList } from "@/lib/types";
import { api } from "@/lib/api";
import { useLists } from "@/lib/lists";
import { useStore } from "@/lib/store";
import { Button, ButtonLink, EmptyState, Notice, Skeleton } from "@/components/ui/primitives";
import { ProductGrid } from "@/components/shop/product/ProductCard";

export function WishlistView() {
  const { wish, wishReady, onAccount } = useLists();
  const { add, toast } = useStore();
  const [items, setItems] = useState<Product[] | null>(null);
  const [err, setErr] = useState(false);
  const key = wish.slice(0, 60).join(",");

  useEffect(() => {
    if (!wishReady) return;
    if (!key) { setItems([]); return; }
    let stale = false;
    api<ProductList>(`/products?ids=${key}&limit=60`)
      .then((r) => { if (stale) return; const order = key.split(",").map(Number); setItems(r.items.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))); setErr(false); })
      .catch(() => { if (!stale) setErr(true); });
    return () => { stale = true; };
  }, [key, wishReady]);

  // a toy removed from the list disappears at once (without waiting for the server)
  const shown = (items || []).filter((p) => wish.includes(p.id));
  if (err) return <Notice tone="danger" icon="alert">Your wishlist could not be loaded. Please check your connection and try again.</Notice>;
  if (!wishReady || items === null) return <div className="grid grid-cols-2 gap-4 md:grid-cols-4" aria-busy="true" aria-label="Loading your wishlist">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[4/5]" />)}</div>;
  if (!shown.length) return (
    <EmptyState icon="heart" title="Your wishlist is empty" text="Tap the heart on any toy to save it here for later.">
      <ButtonLink href="/shop">Browse toys</ButtonLink>
    </EmptyState>
  );
  // Toys with options (size, colour…) need a choice on their own page, so "add all" only takes the simple ones.
  const ready = shown.filter((p) => p.stock > 0 && !p.variants);
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <p className="text-sm text-ink-3">
          <span className="font-medium text-ink">{shown.length} saved {shown.length === 1 ? "toy" : "toys"}</span>
          {onAccount ? " · saved to your account" : <> · kept on this device. <a className="text-ink underline decoration-line-2 underline-offset-4 hover:decoration-ink" href="/login?next=/wishlist">Log in</a> to keep it on every device.</>}
        </p>
        {ready.length > 0 && (
          <Button onClick={() => { ready.forEach((p) => add(p, 1)); toast(`${ready.length} toy${ready.length === 1 ? "" : "s"} added to your bag`); }}>
            Add {ready.length === shown.length ? "all" : `${ready.length} available`} to bag
          </Button>
        )}
      </div>
      <ProductGrid items={shown} />
    </>
  );
}
