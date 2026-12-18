"use client";
// "Send us a message" (POST /api/contact). Messages appear in Admin → Messages. The hidden "website" field catches spam bots.
import { useState, type FormEvent } from "react";
import { api, ShopError } from "@/lib/api";
import { Button, Notice, TextArea, TextField } from "@/components/ui/primitives";

type V = { name: string; email: string; phone: string; subject: string; message: string; website: string };
const EMPTY: V = { name: "", email: "", phone: "", subject: "", message: "", website: "" };

function check(v: V) {
  const e: Partial<Record<keyof V, string>> = {};
  if (v.name.trim().length < 2) e.name = "Please enter your full name.";
  if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(v.email.trim())) e.email = "Please enter a valid email address.";
  if (v.phone.trim() && !/^[+\d][\d\s-]{6,19}$/.test(v.phone.trim())) e.phone = "Please enter a valid phone number, or leave it empty.";
  if (v.subject.trim().length < 3) e.subject = "Please enter a subject.";
  if (v.message.trim().length < 10) e.message = "Please write a message of at least 10 characters.";
  return e;
}

export function ContactForm() {
  const [v, setV] = useState<V>(EMPTY);
  const [errs, setErrs] = useState<Partial<Record<keyof V, string>>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return;
    const x = check(v); setErrs(x);
    const firstBad = Object.keys(x)[0];
    if (firstBad) { setMsg({ ok: false, text: "Please check the highlighted fields." }); (e.currentTarget.elements.namedItem(firstBad) as HTMLElement | null)?.focus(); return; }
    setBusy(true); setMsg(null);
    const body = Object.fromEntries(Object.entries(v).map(([k, s]) => [k, k === "website" ? s : s.trim()]));
    try {
      await api("/contact", { method: "POST", body });
      setMsg({ ok: true, text: `Thank you, ${body.name.split(" ")[0]}. Your message has been sent — we will reply to ${body.email} soon.` });
      setV(EMPTY);
    } catch (err) {
      const s = err instanceof ShopError ? err : null;
      if (s?.fields) setErrs(s.fields as Partial<Record<keyof V, string>>);
      setMsg({ ok: false, text: s?.message || "Sorry, your message could not be sent. Please try again or WhatsApp us." });
    }
    setBusy(false);
  }
  const bind = (k: keyof V) => ({ id: "ct-" + k, name: k, value: v[k], error: errs[k], onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value }) });

  return (
    <form className="rounded-card border border-line bg-surface p-6 sm:p-8" onSubmit={submit} noValidate>
      <h2 className="text-2xl">Send us a message</h2>
      <p className="mt-1 text-sm text-ink-3">We usually reply within one working day.</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <TextField {...bind("name")} label="Full name" autoComplete="name" maxLength={120} required />
        <TextField {...bind("email")} label="Email address" type="email" autoComplete="email" inputMode="email" maxLength={190} required />
        <TextField {...bind("phone")} label="Phone number" optional type="tel" autoComplete="tel" inputMode="tel" maxLength={30} placeholder="03xx xxxxxxx" />
        <TextField {...bind("subject")} label="Subject" maxLength={150} required />
        <TextArea {...bind("message")} label="Message" wrap="sm:col-span-2" rows={6} maxLength={4000} required />
      </div>
      <input className="absolute -left-[9999px] h-0 w-0 opacity-0" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={v.website} onChange={(e) => setV({ ...v, website: e.target.value })} />
      {msg && <Notice tone={msg.ok ? "sage" : "danger"} icon={msg.ok ? "check" : "alert"} className="mt-5">{msg.text}</Notice>}
      <Button type="submit" size="lg" busy={busy} className="mt-6 w-full sm:w-auto">{busy ? "Sending…" : "Send message"}</Button>
    </form>
  );
}
