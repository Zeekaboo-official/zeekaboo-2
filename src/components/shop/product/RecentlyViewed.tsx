"use client";
// "Recently viewed": the last toys opened in this browser (kept only on this device). TrackView records a visit.
import { useEffect, useState } from "react";
import type { Product, ProductList } from "@/lib/types";
import { api } from "@/lib/api";
import { useLists } from "@/lib/lists";
import { SectionHeading } from "@/components/ui/primitives";
import { ProductGrid } from "./ProductCard";

export function TrackView({ id }: { id: number }) {
  const { viewed } = useLists();
  useEffect(() => { viewed(id); }, [id, viewed]);
  return null;
}

export function RecentlyViewed({ exclude, title = "Recently viewed", max = 4 }: { exclude?: number; title?: string; max?: number }) {
  const { recent, wishReady } = useLists();
  const [items, setItems] = useState<Product[]>([]);
  const key = recent.filter((x) => x !== exclude).slice(0, max).join(",");
  useEffect(() => {
    if (!key) { setItems([]); return; }
    let stale = false;
    api<ProductList>(`/products?ids=${key}&limit=${max}`).then((r) => {
      if (stale) return;
      const order = key.split(",").map(Number);
      setItems(r.items.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)));
    }).catch(() => {});
    return () => { stale = true; };
  }, [key, max]);
  if (!wishReady || !items.length) return null;
  return (
    <section aria-labelledby="recentV" className="container-page py-16 md:py-20">
      <SectionHeading id="recentV" eyebrow="Pick up where you left off" title={title} />
      <ProductGrid items={items} />
    </section>
  );
}
