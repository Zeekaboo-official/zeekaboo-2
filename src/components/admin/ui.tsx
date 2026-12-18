"use client";
// Building blocks for admin screens: page header, panels, stat cards, a responsive data table (a table on wide
// screens, cards on phones), pagination, filters kept in the address bar, modal, switch, loading and error states.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { Badge, Button, cn, fieldClass, Notice, Skeleton, type Tone } from "@/components/ui/primitives";

export function PageHeader({ title, text, actions, back }: { title: ReactNode; text?: ReactNode; actions?: ReactNode; back?: [string, string] }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 lg:mb-8">
      <div className="min-w-0">
        {back && <a href={back[0]} className="mb-2 inline-flex items-center gap-1 text-sm text-ink-3 hover:text-ink"><Icon name="arrowL" size={14} />{back[1]}</a>}
        <h1 className="font-display text-[28px] leading-tight md:text-[32px]">{title}</h1>
        {text && <p className="mt-1 text-sm text-ink-3">{text}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, actions, children, className, pad = true }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cn("rounded-card border border-line bg-surface", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          {title && <h2 className="font-sans text-[15px] font-semibold tracking-normal">{title}</h2>}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={pad ? "p-5" : undefined}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, sub, trend, href }: { label: string; value: ReactNode; sub?: ReactNode; trend?: number | null; href?: string }) {
  const inner = (
    <>
      <p className="text-[13px] text-ink-3">{label}</p>
      <p className="mt-1.5 font-display text-[28px] leading-none tabular-nums">{value}</p>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-3">
        {trend !== undefined && trend !== null && Number.isFinite(trend) && (
          <span className={cn("inline-flex items-center gap-0.5 font-medium", trend >= 0 ? "text-sage" : "text-danger")}>{trend >= 0 ? "▲" : "▼"} {Math.abs(trend).toFixed(0)}%</span>
        )}
        {sub}
      </p>
    </>
  );
  const cls = "block rounded-card border border-line bg-surface p-5";
  return href ? <a href={href} className={cn(cls, "transition-colors hover:border-ink-4")}>{inner}</a> : <div className={cls}>{inner}</div>;
}

export const Loading = ({ rows = 6 }: { rows?: number }) => (
  <div className="space-y-3" aria-busy="true" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
);
export const ErrorBox = ({ error, retry }: { error: string; retry?: () => void }) => (
  <Notice tone="danger" icon="alert"><span>{error}</span>{retry && <button type="button" onClick={retry} className="ml-3 underline underline-offset-4">Try again</button>}</Notice>
);
export function NoAccess() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-sand"><Icon name="lock" /></span>
      <h1 className="text-2xl">No access</h1>
      <p className="mt-2 text-sm text-ink-3">Your admin role does not include this section. Ask the store owner if you need it.</p>
    </div>
  );
}
export const Pill = ({ map, k }: { map: Record<string, [string, Tone]>; k: string }) => <Badge tone={(map[k] || [k, "neutral"])[1]}>{(map[k] || [k])[0]}</Badge>;

// ---------- Data table ----------
export interface Column<T> { key: string; label: ReactNode; render(row: T): ReactNode; className?: string; align?: "right"; mobile?: "title" | "hide" | "show" }
export function DataTable<T>({ rows, columns, rowKey, href, empty = "Nothing here yet.", selected, onSelect, caption }: {
  rows: T[]; columns: Column<T>[]; rowKey(r: T): string | number; href?(r: T): string | null; empty?: ReactNode;
  selected?: Set<string | number>; onSelect?(next: Set<string | number>): void; caption?: string;
}) {
  const router = useRouter();
  if (!rows.length) return <div className="px-5 py-14 text-center text-sm text-ink-3">{empty}</div>;
  const allOn = selected && rows.every((r) => selected.has(rowKey(r)));
  const toggle = (k: string | number) => { if (!selected || !onSelect) return; const n = new Set(selected); if (n.has(k)) n.delete(k); else n.add(k); onSelect(n); };
  const toggleAll = () => { if (!selected || !onSelect) return; const n = new Set(selected); rows.forEach((r) => (allOn ? n.delete(rowKey(r)) : n.add(rowKey(r)))); onSelect(n); };
  const go = (r: T, e: React.MouseEvent) => {
    const to = href?.(r); if (!to) return;
    if ((e.target as HTMLElement).closest("a,button,input,select,label,textarea")) return;
    if (e.metaKey || e.ctrlKey) window.open(to, "_blank"); else router.push(to);
  };
  const titleCol = columns.find((c) => c.mobile === "title") || columns[0];
  return (
    <>
      <table className="hidden w-full text-sm md:table">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="border-b border-line text-left text-xs text-ink-3">
          <tr>
            {onSelect && <th className="w-10 py-3 pl-5"><input type="checkbox" aria-label="Select all on this page" checked={Boolean(allOn)} onChange={toggleAll} className="size-4 accent-cobalt" /></th>}
            {columns.map((c) => <th key={c.key} scope="col" className={cn("px-4 py-3 font-medium first:pl-5 last:pr-5", c.align === "right" && "text-right", c.className)}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => {
            const k = rowKey(r);
            return (
              <tr key={k} onClick={(e) => go(r, e)} className={cn(href?.(r) && "cursor-pointer hover:bg-sand/50", selected?.has(k) && "bg-sand/60")}>
                {onSelect && <td className="py-3 pl-5"><input type="checkbox" aria-label="Select row" checked={selected?.has(k) || false} onChange={() => toggle(k)} className="size-4 accent-cobalt" /></td>}
                {columns.map((c) => <td key={c.key} className={cn("px-4 py-3 align-middle first:pl-5 last:pr-5", c.align === "right" && "text-right tabular-nums", c.className)}>{c.render(r)}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
      <ul className="divide-y divide-line md:hidden">
        {rows.map((r) => {
          const k = rowKey(r); const to = href?.(r);
          return (
            <li key={k} className={cn("flex gap-3 px-4 py-3.5", selected?.has(k) && "bg-sand/60")}>
              {onSelect && <input type="checkbox" aria-label="Select row" checked={selected?.has(k) || false} onChange={() => toggle(k)} className="mt-1 size-4 shrink-0 accent-cobalt" />}
              <div className="min-w-0 flex-1">
                <div className="font-medium">{to ? <a href={to} className="hover:underline">{titleCol.render(r)}</a> : titleCol.render(r)}</div>
                <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
                  {columns.filter((c) => c !== titleCol && c.mobile !== "hide").map((c) => (
                    <div key={c.key} className="contents"><dt className="text-ink-3">{c.label}</dt><dd className="min-w-0 text-ink-2">{c.render(r)}</dd></div>
                  ))}
                </dl>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// ---------- Filters in the address bar (?q=…&status=…&page=2) ----------
export function useQueryState() {
  const sp = useSearchParams(); const router = useRouter(); const path = usePathname();
  const get = useCallback((k: string, d = "") => sp.get(k) ?? d, [sp]);
  const set = useCallback((changes: Record<string, string | number | null | undefined>, keepPage = false) => {
    const q = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(changes)) { if (v === null || v === undefined || v === "") q.delete(k); else q.set(k, String(v)); }
    if (!keepPage && !("page" in changes)) q.delete("page");
    const s = q.toString(); router.replace(path + (s ? "?" + s : ""), { scroll: false });
  }, [sp, router, path]);
  return { get, set, query: sp.toString() };
}

export function SearchInput({ value, onChange, placeholder = "Search…", className }: { value: string; onChange(v: string): void; placeholder?: string; className?: string }) {
  const [v, setV] = useState(value);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => setV(value), [value]);
  return (
    <div className={cn("relative", className)}>
      <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
      <input type="search" value={v} placeholder={placeholder} aria-label={placeholder}
        onChange={(e) => { setV(e.target.value); clearTimeout(t.current); const x = e.target.value; t.current = setTimeout(() => onChange(x.trim()), 350); }}
        className={cn(fieldClass, "h-10 pl-9 text-sm")} />
    </div>
  );
}
export function Select({ value, onChange, children, label, className }: { value: string; onChange(v: string): void; children: ReactNode; label: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={cn(fieldClass, "h-10 appearance-none pr-9 text-sm")}>{children}</select>
      <Icon name="chevD" size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
    </div>
  );
}

export function Pagination({ total, limit, page, onPage }: { total: number; limit: number; page: number; onPage(p: number): void }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-ink-3">
      <span>{total.toLocaleString("en-US")} {total === 1 ? "result" : "results"}{pages > 1 && ` · page ${page} of ${pages}`}</span>
      {pages > 1 && (
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}><Icon name="chevL" size={14} />Previous</Button>
          <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next<Icon name="chevR" size={14} /></Button>
        </div>
      )}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange(v: boolean): void; label: ReactNode; hint?: ReactNode; disabled?: boolean }) {
  return (
    <label className={cn("flex cursor-pointer items-start justify-between gap-4", disabled && "cursor-not-allowed opacity-60")}>
      <span><span className="block text-sm font-medium text-ink-2">{label}</span>{hint && <span className="mt-0.5 block text-[13px] text-ink-3">{hint}</span>}</span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden="true" className="relative mt-0.5 h-6 w-10 shrink-0 rounded-full bg-line-2 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-ink peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-ink/30" />
    </label>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose(): void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>("input,select,textarea,button")?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key); document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = ""; prev?.focus(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/40 p-0 animate-fade-in sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="mdT" className={cn("flex max-h-[92dvh] w-full flex-col rounded-t-card bg-surface shadow-pop sm:rounded-card", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="mdT" className="font-sans text-base font-semibold tracking-normal">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-full hover:bg-sand"><Icon name="close" size={18} /></button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex justify-end gap-3 border-t border-line px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export const Thumb = ({ src, alt = "" }: { src?: string | null; alt?: string }) => (
  <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-media border border-line bg-sand">
    {src ? <img src={src} alt={alt} className="size-full object-cover" loading="lazy" /> : <Icon name="image" size={16} className="text-ink-4" />}
  </span>
);
