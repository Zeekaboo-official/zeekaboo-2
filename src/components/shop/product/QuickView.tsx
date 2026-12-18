"use client";
// Quick view: a product's photos and buying options in a window over the list, loaded from the same API as the
// product page (GET /api/products/<slug>) – so price, options and stock are the real, current ones.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ProductDetail } from "@/lib/types";
import { api } from "@/lib/api";
import { url } from "@/lib/addresses";
import { useStore } from "@/lib/store";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/primitives";
import { Gallery } from "./Gallery";
import { PurchasePanel } from "./PurchasePanel";

export function QuickViewButton({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Quick view: ${name}`} className={className}><Icon name="eye" size={16} />Quick view</button>
      {open && <QuickView slug={slug} onClose={() => setOpen(false)} />}
    </>
  );
}

function QuickView({ slug, onClose }: { slug: string; onClose(): void }) {
  const { boot } = useStore();
  const [d, setD] = useState<ProductDetail | null>(null);
  const [err, setErr] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    api<ProductDetail>("/products/" + encodeURIComponent(slug)).then(setD).catch(() => setErr(true));
    const prev = document.activeElement as HTMLElement | null;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key); document.documentElement.classList.add("locked");
    box.current?.focus();
    return () => { document.removeEventListener("keydown", key); document.documentElement.classList.remove("locked"); prev?.focus(); };
  }, [slug, onClose]);
  const p = d?.product;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-ink/50 backdrop-blur-sm animate-fade-in sm:items-center sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={p ? `Quick view: ${p.name}` : "Quick view"} className="relative max-h-[92dvh] w-full max-w-5xl overflow-y-auto rounded-t-[28px] bg-canvas p-4 shadow-pop focus:outline-none sm:rounded-[28px] sm:p-7">
        <button type="button" onClick={onClose} aria-label="Close quick view" className="absolute right-3 top-3 z-20 grid size-11 place-items-center rounded-full bg-surface shadow-lift hover:text-cobalt"><Icon name="close" size={20} /></button>
        {err && <p className="py-16 text-center text-ink-3">This toy could not be loaded. <a className="text-cobalt underline" href={url.product(slug)}>Open its page</a></p>}
        {!p && !err && <div className="grid gap-6 md:grid-cols-2"><Skeleton className="aspect-square" /><Skeleton className="h-96" /></div>}
        {p && (
          <div className="grid gap-6 md:grid-cols-2 md:gap-10">
            <Gallery p={p} />
            <div>
              {p.brand && <p className="eyebrow">{p.brand.name}</p>}
              <h2 className="mt-2 text-[28px] sm:text-[34px]">{p.name}</h2>
              {p.description && <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-ink-3">{p.description}</p>}
              <div className="mt-5"><PurchasePanel p={p} lowStock={boot.settings.lowStockAlert || 5} /></div>
              <a href={url.product(p.slug)} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-cobalt hover:underline">See full details <Icon name="arrowR" size={15} /></a>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
