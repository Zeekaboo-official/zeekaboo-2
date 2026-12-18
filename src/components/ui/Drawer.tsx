"use client";
// Side panel (bag, phone menu, filters): slides in, keeps keyboard focus inside while open, closes with Escape or a
// click outside, locks page scrolling, and returns focus to the button that opened it.
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "./primitives";
import { Icon } from "./Icon";

export function Drawer({ id, open, onClose, side = "right", label, title, children, footer, width = "max-w-[440px]" }:
  { id: string; open: boolean; onClose(): void; side?: "left" | "right"; label: string; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    document.documentElement.classList.add("locked");
    const el = panel.current;
    requestAnimationFrame(() => el?.querySelector<HTMLElement>("[data-autofocus]")?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key !== "Tab" || !el) return;
      const f = [...el.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("locked");
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80]">
      <div className="absolute inset-0 bg-ink/30 animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div ref={panel} id={id} role="dialog" aria-modal="true" aria-label={label}
        className={cn("absolute top-0 bottom-0 flex w-full flex-col bg-surface shadow-pop", width, side === "right" ? "right-0 animate-slide-in-right" : "left-0 animate-slide-in-left")}>
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">{title}</div>
          <button type="button" onClick={onClose} aria-label={`Close ${label.toLowerCase()}`} data-autofocus className="grid size-10 place-items-center rounded-full hover:bg-sand"><Icon name="close" size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <div className="border-t border-line bg-surface px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}
