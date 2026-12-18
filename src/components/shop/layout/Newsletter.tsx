"use client";
// Newsletter sign-up (POST /api/newsletter). The hidden "website" field catches spam bots.
import { useRef, useState } from "react";
import { api } from "@/lib/api";
import { Button, cn } from "@/components/ui/primitives";

export function Newsletter({ button, dark = false, tone }: { button: string; dark?: boolean; tone?: "coral" }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const last = useRef("");
  const hp = useRef<HTMLInputElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const v = email.trim().toLowerCase();
    if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(v)) return setMsg({ ok: false, text: "Please enter a valid email address, like name@example.com." });
    if (v === last.current) return setMsg({ ok: true, text: "You're already subscribed with this email. Thank you!" });
    setBusy(true);
    try {
      const r = await api<{ already: boolean }>("/newsletter", { method: "POST", body: { email: v, website: hp.current?.value || "" } });
      last.current = v; setEmail("");
      setMsg({ ok: true, text: r.already ? "You're already on our list. Thank you!" : "Thank you – you're on the list." });
    } catch (err) { setMsg({ ok: false, text: (err as Error).message || "Sorry, something went wrong. Please try again." }); }
    setBusy(false);
  }

  return (
    <form id="newsletter" onSubmit={submit} noValidate className="w-full">
      <label className="sr-only" htmlFor="newsEmail">Email address</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id="newsEmail" name="email" type="email" inputMode="email" autoComplete="email" placeholder="Your email address" maxLength={190} required
          value={email} onChange={(e) => { setEmail(e.target.value); if (msg && !msg.ok) setMsg(null); }} aria-invalid={msg && !msg.ok ? true : undefined} aria-describedby="newsMsg"
          className={cn("h-[52px] min-w-0 flex-1 rounded-full border-2 px-5 text-[15px] focus:outline-none", tone === "coral" ? "border-transparent bg-white text-ink placeholder:text-ink-3 focus:border-ink" : dark ? "border-white/20 bg-white/5 text-white placeholder:text-white/50 focus:border-white" : "border-line-2 bg-surface focus:border-cobalt")} />
        <Button type="submit" size="lg" variant={dark ? "secondary" : "primary"} busy={busy} className={tone === "coral" ? "bg-ink! shadow-none! hover:bg-ink-2!" : undefined}>{busy ? "Subscribing…" : button}</Button>
      </div>
      <input ref={hp} className="hidden" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <p id="newsMsg" role="status" aria-live="polite" className={cn("mt-2 min-h-5 text-[13px]", msg ? (tone === "coral" ? "font-semibold text-ink" : msg.ok ? (dark ? "text-[#bfe0cd]" : "text-sage") : (dark ? "text-[#ffc9c2]" : "text-danger")) : "")}>{msg?.text}</p>
    </form>
  );
}
