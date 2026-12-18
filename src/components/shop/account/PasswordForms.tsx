"use client";
// Forgot password (sends a reset link) and Reset password (the link from the email: /reset-password?token=…)
import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";
import { ButtonLink, Notice, TextField } from "@/components/ui/primitives";
import { EMAIL, errText, linkBtn, MsgBox, SubmitButton, type Msg } from "./shared";

export function ForgotForm() {
  const [email, setEmail] = useState(""); const [msg, setMsg] = useState<Msg>(null); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) return setMsg({ ok: false, text: "Please enter a valid email address." });
    setBusy(true);
    try { const r = await api<{ message: string }>("/account/forgot-password", { method: "POST", body: { email: email.trim() } }); setMsg({ ok: true, text: r.message }); }
    catch (err) { setMsg({ ok: false, text: errText(err) }); }
    setBusy(false);
  }
  return (
    <>
      <form onSubmit={submit} noValidate className="space-y-5">
        <TextField id="fEmail" label="Email" type="email" autoComplete="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} />
        <SubmitButton busy={busy} label="Send reset link" busyLabel="Sending…" />
      </form>
      <div aria-live="polite"><MsgBox msg={msg} /></div>
      <p className="mt-6 text-center"><a className={linkBtn} href="/login">Back to log in</a></p>
    </>
  );
}

export function ResetForm() {
  const token = useSearchParams().get("token") || "";
  const router = useRouter();
  const { toast } = useStore();
  const [p1, setP1] = useState(""); const [p2, setP2] = useState("");
  const [msg, setMsg] = useState<Msg>(null); const [busy, setBusy] = useState(false);
  if (!token) return (
    <>
      <Notice tone="honey" icon="alert">This reset link is missing its code. Please open the link from your email again, or ask for a new one.</Notice>
      <ButtonLink href="/forgot-password" size="lg" className="mt-5 w-full">Get a new link</ButtonLink>
    </>
  );
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (p1.length < 8) return setMsg({ ok: false, text: "Password must be at least 8 characters." });
    if (p1 !== p2) return setMsg({ ok: false, text: "The two passwords are not the same." });
    setBusy(true);
    try { await api("/account/reset-password", { method: "POST", body: { token, password: p1 } }); toast("Password changed"); router.replace("/account"); }
    catch (err) { setMsg({ ok: false, text: errText(err) }); setBusy(false); }
  }
  return (
    <>
      <form onSubmit={submit} noValidate className="space-y-5">
        <TextField id="p1" label="New password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters." value={p1} onChange={(e) => setP1(e.target.value)} />
        <TextField id="p2" label="New password again" type="password" autoComplete="new-password" required value={p2} onChange={(e) => setP2(e.target.value)} />
        <SubmitButton busy={busy} label="Save new password" busyLabel="Saving…" />
      </form>
      <div aria-live="polite"><MsgBox msg={msg} /></div>
    </>
  );
}
