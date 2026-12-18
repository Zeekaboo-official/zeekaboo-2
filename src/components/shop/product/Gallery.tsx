"use client";
// Product photos: large photo with previous / next, swipe on phones, hover zoom on computers (follows the pointer),
// thumbnails, and a full-screen viewer (click the photo or "Full screen"): ← → keys, swipe, thumbnails, click to zoom
// 2× and move to look around, Esc to close, focus kept inside. A toy without photos shows its labelled placeholder.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/components/ui/primitives";
import { ProductImage } from "./ProductImage";

export function Gallery({ p }: { p: Product }) {
  const imgs = p.images || [];
  const n = imgs.length;
  const [cur, setCur] = useState(0);
  const [viewer, setViewer] = useState(false);
  const [lens, setLens] = useState<string | null>(null);
  const show = useCallback((i: number) => setCur(((i % n) + n) % n), [n]);
  const swipe = useRef<{ x: number; moved: boolean } | null>(null);
  const canHover = useRef(false);
  useEffect(() => { canHover.current = window.matchMedia("(hover: hover) and (pointer: fine)").matches; }, []);
  useEffect(() => { const t = setTimeout(() => imgs.slice(1, 6).forEach((im) => { new Image().src = im.large; }), 1200); return () => clearTimeout(t); }, [imgs]);

  if (!n) return (
    <div className="aspect-square overflow-hidden rounded-card">
      <ProductImage image={null} alt={p.name} artName={p.art} />
    </div>
  );

  const im = imgs[cur];
  return (
    <div className="lg:sticky lg:top-24">
      <div className="flex flex-col-reverse gap-3 md:flex-row">
        {n > 1 && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto md:max-h-[640px] md:w-20 md:flex-col md:overflow-y-auto">
            {imgs.map((x, i) => (
              <button key={x.id} type="button" onClick={() => show(i)} aria-label={`Photo ${i + 1} of ${n}`} aria-current={i === cur}
                className={cn("size-16 shrink-0 overflow-hidden rounded-media border bg-sand transition md:size-20", i === cur ? "border-ink" : "border-transparent opacity-70 hover:opacity-100")}>
                <img src={x.small} alt="" loading="lazy" width={80} height={80} className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}
        <div className="relative flex-1">
          <button type="button" aria-label={`Open full-screen photos of ${p.name}`}
            className="relative block aspect-square w-full overflow-hidden rounded-card bg-sand cursor-zoom-in"
            onClick={() => { if (swipe.current?.moved) { swipe.current = null; return; } setViewer(true); }}
            onMouseMove={(e) => { if (!canHover.current) return; const r = e.currentTarget.getBoundingClientRect(); setLens(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}
            onMouseLeave={() => setLens(null)}
            onTouchStart={(e) => { swipe.current = { x: e.touches[0].clientX, moved: false }; }}
            onTouchEnd={(e) => { const s = swipe.current; if (!s || n < 2) return; const dx = e.changedTouches[0].clientX - s.x; if (Math.abs(dx) > 40) { s.moved = true; show(cur + (dx < 0 ? 1 : -1)); } }}>
            <img src={im.large} srcSet={`${im.small} 480w, ${im.large} 1200w`} sizes="(min-width: 1024px) 50vw, 100vw" alt={im.alt || p.name}
              width={1200} height={1200} fetchPriority="high" className="size-full object-cover transition-transform duration-200"
              style={lens ? { transform: "scale(1.8)", transformOrigin: lens } : undefined} />
          </button>
          {n > 1 && <>
            <button type="button" onClick={() => show(cur - 1)} aria-label="Previous photo" className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 shadow-lift hover:bg-surface"><Icon name="chevL" size={18} /></button>
            <button type="button" onClick={() => show(cur + 1)} aria-label="Next photo" className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 shadow-lift hover:bg-surface"><Icon name="chevR" size={18} /></button>
          </>}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between">
            {n > 1 ? <span className="rounded-full bg-surface/90 px-2.5 py-1 text-xs tabular-nums text-ink-2" aria-live="polite">{cur + 1} / {n}</span> : <span />}
            <span className="flex items-center gap-1.5 rounded-full bg-surface/90 px-2.5 py-1 text-xs text-ink-2"><Icon name="expand" size={14} />Full screen</span>
          </div>
        </div>
      </div>
      {im.credit && <p className="mt-2 text-xs text-ink-3">Photo: {im.credit}</p>}
      {viewer && <Viewer images={imgs.map((x, i) => ({ src: x.large, thumb: x.small, alt: x.alt || `${p.name} – photo ${i + 1}` }))} cur={cur} onChange={show} onClose={() => setViewer(false)} />}
    </div>
  );
}

function Viewer({ images, cur, onChange, onClose }: { images: { src: string; thumb: string; alt: string }[]; cur: number; onChange(i: number): void; onClose(): void }) {
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("");
  const down = useRef<number | null>(null);
  const moved = useRef(false);
  const n = images.length;

  useEffect(() => { setZoom(false); setOrigin(""); }, [cur]);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    document.documentElement.classList.add("locked");
    box.current?.querySelector<HTMLElement>("[data-close]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onChange(cur + 1);
      else if (e.key === "ArrowLeft") onChange(cur - 1);
      else if (e.key === "Tab" && box.current) {
        const f = [...box.current.querySelectorAll<HTMLElement>("button")].filter((b) => b.offsetParent);
        const i = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("locked"); opener?.focus(); };
  }, [cur, onChange, onClose]);

  const aim = (x: number, y: number) => { const r = img.current?.getBoundingClientRect(); if (r) setOrigin(`${((x - r.left) / r.width) * 100}% ${((y - r.top) / r.height) * 100}%`); };
  const it = images[cur];
  return (
    <div ref={box} role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-[95] flex flex-col bg-canvas animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4">
        <span className="text-sm tabular-nums text-ink-3" aria-live="polite">{n > 1 ? `${cur + 1} / ${n}` : ""}</span>
        <button type="button" data-close onClick={onClose} aria-label="Close photo viewer" className="grid size-10 place-items-center rounded-full hover:bg-sand"><Icon name="close" size={22} /></button>
      </div>
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4"
        onPointerDown={(e) => { down.current = e.clientX; moved.current = false; }}
        onPointerUp={(e) => { if (down.current === null) return; const dx = e.clientX - down.current; down.current = null; if (Math.abs(dx) > 50 && !zoom && n > 1) { moved.current = true; onChange(cur + (dx < 0 ? 1 : -1)); } }}
        onPointerMove={(e) => { if (zoom) aim(e.clientX, e.clientY); }}>
        <img ref={img} src={it.src} alt={it.alt} className={cn("max-h-full max-w-full object-contain transition-transform duration-200", zoom ? "scale-[2] cursor-zoom-out" : "cursor-zoom-in")}
          style={origin ? { transformOrigin: origin } : undefined}
          onClick={(e) => { if (moved.current) { moved.current = false; return; } if (!zoom) aim(e.clientX, e.clientY); else setOrigin(""); setZoom(!zoom); }} />
        {n > 1 && <>
          <button type="button" onClick={() => onChange(cur - 1)} aria-label="Previous photo" className="absolute left-4 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-surface shadow-lift"><Icon name="chevL" size={22} /></button>
          <button type="button" onClick={() => onChange(cur + 1)} aria-label="Next photo" className="absolute right-4 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-surface shadow-lift"><Icon name="chevR" size={22} /></button>
        </>}
      </div>
      {n > 1 && (
        <div className="no-scrollbar flex justify-center gap-2 overflow-x-auto px-4 py-4">
          {images.map((x, i) => <button key={i} type="button" onClick={() => onChange(i)} aria-label={`Photo ${i + 1}`} aria-current={i === cur} className={cn("size-14 shrink-0 overflow-hidden rounded-media border", i === cur ? "border-ink" : "border-transparent opacity-60")}><img src={x.thumb} alt="" className="size-full object-cover" /></button>)}
        </div>
      )}
    </div>
  );
}
