"use client";
// Round "add to bag" button on a product card. Toys with options (colour, size…) open their page to choose one.
import type { Product } from "@/lib/types";
import { useStore } from "@/lib/store";
import { url } from "@/lib/addresses";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/components/ui/primitives";

const base = "grid size-11 place-items-center rounded-full bg-cobalt text-white shadow-brand transition-all duration-200 hover:scale-110 hover:bg-cobalt-deep active:scale-95";

export function QuickAdd({ p, className }: { p: Product; className?: string }) {
  const { add } = useStore();
  if (p.variants) return <a href={url.product(p.slug)} aria-label={`Choose ${p.variants.label.toLowerCase()} for ${p.name}`} title={`Choose ${p.variants.label.toLowerCase()}`} className={cn(base, className)}><Icon name="sliders" size={18} /></a>;
  return <button type="button" onClick={() => add(p, 1)} aria-label={`Add ${p.name} to bag`} title="Add to bag" className={cn(base, className)}><Icon name="plus" size={20} weight={2.2} /></button>;
}
