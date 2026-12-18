"use client";
// Find an order with its order number and the mobile number used (GET /api/track), then open the order page.
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ShopError } from "@/lib/api";
import { Button, Notice, TextField } from "@/components/ui/primitives";

export function TrackForm() {
  const router = useRouter();
  const [no, setNo] = useState(""); const [phone, setPhone] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!no.trim() || !phone.trim()) { setErr("Please enter your order number and mobile number."); return; }
    setBusy(true); setErr("");
    try {
      const r = await api<{ number: string; token: string }>(`/track?number=${encodeURIComponent(no.trim())}&phone=${encodeURIComponent(phone.trim())}`);
      router.push(`/order/${encodeURIComponent(r.number)}?t=${encodeURIComponent(r.token)}`);
    } catch (x) { setErr(x instanceof ShopError ? x.message : "Something went wrong. Please try again."); setBusy(false); }
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <TextField id="tNo" label="Order number" placeholder="ZK-…" autoComplete="off" required value={no} onChange={(e) => setNo(e.target.value.toUpperCase())} />
      <TextField id="tPh" label="Mobile number" type="tel" inputMode="tel" placeholder="03xx xxxxxxx" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
      <Button type="submit" size="lg" className="w-full" busy={busy}>{busy ? "Finding your order…" : "Find my order"}</Button>
      {err && <Notice tone="danger" icon="alert">{err}</Notice>}
    </form>
  );
}
