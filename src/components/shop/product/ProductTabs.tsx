"use client";
// Tabs on the product page (Description, Specifications, Reviews, Shipping & returns). All panels are in the page's
// HTML (search engines and screen readers get everything); only the chosen one is shown. Arrow keys move between
// tabs; a link to #reviews opens the Reviews tab.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/components/ui/primitives";

export function ProductTabs({ tabs }: { tabs: { id: string; label: ReactNode; content: ReactNode }[] }) {
  const [cur, setCur] = useState(tabs[0]?.id);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fromHash = () => {
      const h = location.hash.slice(1);
      if (tabs.some((t) => t.id === h)) { setCur(h); requestAnimationFrame(() => document.getElementById("details")?.scrollIntoView({ behavior: "smooth", block: "start" })); }
    };
    fromHash(); window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);
  const onKey = (e: React.KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === cur); let n = -1;
    if (e.key === "ArrowRight") n = (i + 1) % tabs.length; else if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") n = 0; else if (e.key === "End") n = tabs.length - 1;
    if (n < 0) return;
    e.preventDefault(); setCur(tabs[n].id); list.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[n]?.focus();
  };
  return (
    <div id="details" className="scroll-mt-28">
      <div ref={list} role="tablist" aria-label="Product information" onKeyDown={onKey} className="no-scrollbar flex gap-8 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={cur === t.id} aria-controls={`panel-${t.id}`} tabIndex={cur === t.id ? 0 : -1} onClick={() => setCur(t.id)}
            className={cn("-mb-px shrink-0 border-b-2 pb-3.5 pt-1 text-[15px] transition-colors", cur === t.id ? "border-ink text-ink" : "border-transparent text-ink-3 hover:text-ink")}>{t.label}</button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={cur !== t.id} tabIndex={0} className="pt-8 focus-visible:outline-none">
          <span id={t.id} className="relative -top-40 block" />{t.content}
        </div>
      ))}
    </div>
  );
}
