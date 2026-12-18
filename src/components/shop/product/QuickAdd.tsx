"use client";
// "Add to bag" on a product card. Toys with options (colour, size…) open their page to choose one instead.
import type { Product } from "@/lib/types";
import { useStore } from "@/lib/store";
import { url } from "@/lib/addresses";
import { cn } from "@/components/ui/primitives";

const base = "z-10 flex h-10 items-center justify-center rounded-field bg-surface/95 text-[13px] font-medium text-ink shadow-lift backdrop-blur transition-colors hover:bg-ink hover:text-white";

export function QuickAdd({ p, className }: { p: Product; className?: string }) {
  const { add } = useStore();
  if (p.variants) return <a href={url.product(p.slug)} className={cn(base, className)}>Choose {p.variants.label.toLowerCase()}</a>;
  return <button type="button" onClick={() => add(p, 1)} aria-label={`Add ${p.name} to bag`} className={cn(base, className)}>Add to bag</button>;
}
