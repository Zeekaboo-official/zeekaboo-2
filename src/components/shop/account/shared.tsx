"use client";
// Shared parts of the account pages: messages, the "safe next page" rule and the email-code (OTP) step.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ShopError } from "@/lib/api";
import { Button, Notice, TextField } from "@/components/ui/primitives";

// Only go back to pages on this website after logging in
export const safeNext = (n: string | null) => (n && /^\/[a-z]/i.test(n) && !n.startsWith("//") ? n : "/account");
export const nextQuery = (n: string | null) => (n ? "?next=" + encodeURIComponent(n) : "");
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const errText = (e: unknown) => (e instanceof ShopError ? e.message : "Something went wrong. Please try again.");

export type Msg = { ok: boolean; text: string } | null;
export function MsgBox({ msg, className }: { msg: Msg; className?: string }) {
  if (!msg) return null;
  return <Notice tone={msg.ok ? "sage" : "danger"} icon={msg.ok ? "check" : "alert"} className={className ?? "mt-5"}>{msg.text}</Notice>;
}

export function SubmitButton({ busy, label, busyLabel }: { busy: boolean; label: string; busyLabel: string }) {
  return <Button type="submit" size="lg" busy={busy} className="mt-2 w-full">{busy ? busyLabel : label}</Button>;
}

export const linkBtn = "text-sm text-ink underline decoration-line-2 underline-offset-4 hover:decoration-ink disabled:text-ink-4 disabled:no-underline disabled:cursor-not-allowed";

// "We sent a 6-digit code to …": code box, Verify, and "Send a new code" (after 60 seconds)
export function CodeStep({ email, verify, resend, back }: { email: string; verify(code: string): Promise<void>; resend(): Promise<{ resendIn?: number } | unknown>; back?: () => void }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(60);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) { setMsg({ ok: false, text: "Please enter the 6-digit code from the email." }); return; }
    setBusy(true);
    try { await verify(code); } catch (err) { setMsg({ ok: false, text: errText(err) }); input.current?.select(); setBusy(false); }
  }
  async function again() {
    try {
      const r = (await resend()) as { resendIn?: number } | undefined;
      setMsg({ ok: true, text: "A new code is on its way. Only the newest code works." }); setCode(""); input.current?.focus();
      setLeft((r && r.resendIn) || 60);
    } catch (err) { setMsg({ ok: false, text: errText(err) }); }
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <p className="text-sm leading-6 text-ink-2">We sent a 6-digit code to <b className="font-semibold text-ink">{email}</b>. It works for 10 minutes — check your spam folder if you can&apos;t see it.</p>
      <TextField ref={input} id="otpCode" label="6-digit code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} required
        className="h-14 text-center font-mono text-2xl tracking-[0.5em]" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
      <SubmitButton busy={busy} label="Verify" busyLabel="Checking…" />
      <div aria-live="polite"><MsgBox msg={msg} className="mt-0" /></div>
      <p className="flex flex-wrap items-center justify-between gap-3">
        <span><button type="button" className={linkBtn} onClick={again} disabled={left > 0}>Send a new code</button>{left > 0 && <span className="text-sm text-ink-3"> in {left}s</span>}</span>
        {back && <button type="button" className={linkBtn} onClick={back}>Use a different email</button>}
      </p>
    </form>
  );
}
