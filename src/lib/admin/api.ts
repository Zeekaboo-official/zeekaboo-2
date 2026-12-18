"use client";
// The admin portal's link to the admin API (/api/admin/…). Every call carries the admin header the server requires
// for changes (backend/middleware/security.js) and the session cookie. The server checks the login and the admin's
// role on every request; a 401 sends the browser back to the login page.
import { useCallback, useEffect, useRef, useState } from "react";

export class AdminError extends Error {
  constructor(message: string, public status: number, public fields?: Record<string, string>) { super(message); }
}

export async function adminApi<T = Record<string, unknown>>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const isForm = typeof FormData !== "undefined" && opts.body instanceof FormData;
  const res = await fetch("/api/admin" + path, {
    method: opts.method || "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "X-Requested-With": "zeekaboo-admin", Accept: "application/json", ...(opts.body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}) },
    body: opts.body === undefined ? undefined : isForm ? (opts.body as FormData) : JSON.stringify(opts.body),
  });
  let data: Record<string, unknown> = {};
  try { data = await res.json(); } catch { /* empty body */ }
  if (res.status === 401 && path !== "/login") {
    if (typeof window !== "undefined") window.location.href = "/admin/login?next=" + encodeURIComponent(window.location.pathname + window.location.search);
    throw new AdminError((data.error as string) || "Please log in.", 401);
  }
  if (!res.ok) throw new AdminError((data.error as string) || "Something went wrong. Please try again.", res.status, data.fields as Record<string, string> | undefined);
  return data as T;
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

// Load data for a screen: { data, error, loading, reload }. A new path loads again; older answers are ignored.
export function useAdminData<T>(path: string | null) {
  const [state, setState] = useState<{ data: T | null; error: string; loading: boolean }>({ data: null, error: "", loading: Boolean(path) });
  const seq = useRef(0);
  const load = useCallback(async (quiet = false) => {
    if (!path) return;
    const n = ++seq.current;
    if (!quiet) setState((s) => ({ ...s, loading: true, error: "" }));
    try { const d = await adminApi<T>(path); if (n === seq.current) setState({ data: d, error: "", loading: false }); }
    catch (e) { if (n === seq.current) setState((s) => ({ ...s, error: errorText(e), loading: false })); }
  }, [path]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: () => load(true) };
}
