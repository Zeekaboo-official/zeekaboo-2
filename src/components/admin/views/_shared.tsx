"use client";
// Small helpers shared by the catalogue-setup, content and administration screens.
import { useRef, useState, type ReactNode } from "react";
import { adminApi, errorText } from "@/lib/admin/api";
import { Button, cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";

// Picks one image file and POSTs it as "image" to the given admin API path; returns the JSON answer.
export function UploadButton<T>({ path, label = "Upload", onDone, onError, size = "sm", variant = "secondary" }: {
  path: string; label?: ReactNode; onDone(r: T): void; onError(msg: string): void; size?: "sm" | "md"; variant?: "secondary" | "ghost";
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function pick(f: File | undefined) {
    if (!f) return;
    setBusy(true);
    const fd = new FormData(); fd.append("image", f);
    try { onDone(await adminApi<T>(path, { method: "POST", body: fd })); } catch (e) { onError(errorText(e)); }
    setBusy(false); if (input.current) input.current.value = "";
  }
  return (
    <>
      <Button size={size} variant={variant} busy={busy} onClick={() => input.current?.click()}><Icon name="upload" size={14} />{label}</Button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
    </>
  );
}

export const Grid = ({ children, cols = 2, className }: { children: ReactNode; cols?: 2 | 3; className?: string }) => (
  <div className={cn("grid gap-4", cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2", className)}>{children}</div>
);

export function Empty({ icon = "box", title, text, children }: { icon?: string; title: string; text?: ReactNode; children?: ReactNode }) {
  return (
    <div className="px-5 py-14 text-center">
      <span className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-sand text-ink-3"><Icon name={icon} size={20} /></span>
      <p className="font-medium">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-3">{text}</p>}
      {children && <div className="mt-4 flex justify-center gap-2">{children}</div>}
    </div>
  );
}

export const IconBtn = ({ icon, label, onClick, disabled, danger }: { icon: string; label: string; onClick(): void; disabled?: boolean; danger?: boolean }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
    className={cn("grid size-8 place-items-center rounded-field text-ink-2 transition-colors hover:bg-sand disabled:opacity-30 disabled:hover:bg-transparent", danger && "text-danger hover:bg-danger-soft")}>
    <Icon name={icon} size={16} />
  </button>
);
