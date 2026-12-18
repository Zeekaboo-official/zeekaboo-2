"use client";
import { useState, type FormEvent } from "react";
import { adminApi, errorText } from "@/lib/admin/api";
import { Button, Notice, TextField } from "@/components/ui/primitives";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await adminApi("/login", { method: "POST", body: { email: email.trim(), password } }); window.location.href = next; }
    catch (x) { setErr(errorText(x)); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <TextField id="le" label="Email" type="email" autoComplete="username" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
      <TextField id="lp" label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      {err && <Notice tone="danger" icon="alert">{err}</Notice>}
      <Button type="submit" size="lg" busy={busy} className="w-full">{busy ? "Logging in…" : "Log in"}</Button>
    </form>
  );
}
