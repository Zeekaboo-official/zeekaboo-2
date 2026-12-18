"use client";
// Admin portal state shared by every screen: who is logged in and what their role allows, toast messages and an
// in-page "Are you sure?" box (no browser pop-ups).
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Button, cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";

export interface AdminUser { id: number; email: string; name: string; role: string; permissions: string[] }
interface ConfirmOpts { title: string; text?: ReactNode; yes?: string; danger?: boolean }
interface Ctx {
  me: AdminUser; storeName: string; can(perm: string): boolean;
  toast(text: string, kind?: "ok" | "error"): void;
  confirm(o: ConfirmOpts): Promise<boolean>;
}
const C = createContext<Ctx | null>(null);
export const useAdmin = () => { const c = useContext(C); if (!c) throw new Error("useAdmin outside AdminProvider"); return c; };

export function AdminProvider({ me, storeName, children }: { me: AdminUser; storeName: string; children: ReactNode }) {
  const can = useCallback((p: string) => me.permissions.includes("*") || me.permissions.includes(p), [me.permissions]);
  const [t, setT] = useState<{ text: string; kind: "ok" | "error"; n: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toast = useCallback((text: string, kind: "ok" | "error" = "ok") => {
    setT({ text, kind, n: Date.now() }); clearTimeout(timer.current);
    timer.current = setTimeout(() => setT(null), kind === "error" ? 6000 : 3200);
  }, []);
  const [ask, setAsk] = useState<(ConfirmOpts & { done(v: boolean): void }) | null>(null);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((done) => setAsk({ ...o, done })), []);
  const yesRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!ask) return;
    yesRef.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { ask.done(false); setAsk(null); } };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [ask]);
  const end = (v: boolean) => { ask?.done(v); setAsk(null); };

  return (
    <C.Provider value={{ me, storeName, can, toast, confirm }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[90] flex justify-center px-4">
        {t && (
          <div key={t.n} role={t.kind === "error" ? "alert" : "status"} className={cn("pointer-events-auto flex max-w-lg animate-fade-in items-start gap-2.5 rounded-field px-4 py-3 text-sm shadow-pop", t.kind === "error" ? "bg-danger text-white" : "bg-ink text-white")}>
            <Icon name={t.kind === "error" ? "alert" : "check"} size={18} className="mt-px shrink-0" />{t.text}
          </div>
        )}
      </div>
      {ask && (
        <div className="fixed inset-0 z-[95] grid place-items-center bg-ink/40 p-4 animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) end(false); }}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="askT" className="w-full max-w-md rounded-card bg-surface p-6 shadow-pop">
            <h2 id="askT" className="font-sans text-lg font-semibold tracking-normal">{ask.title}</h2>
            {ask.text && <div className="mt-2 text-sm leading-6 text-ink-2">{ask.text}</div>}
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => end(false)}>Cancel</Button>
              <button ref={yesRef} type="button" onClick={() => end(true)} className={cn("inline-flex h-11 items-center rounded-field px-5 text-sm font-medium text-white", ask.danger ? "bg-danger hover:opacity-90" : "bg-ink hover:bg-ink-2")}>{ask.yes || "Yes"}</button>
            </div>
          </div>
        </div>
      )}
    </C.Provider>
  );
}
