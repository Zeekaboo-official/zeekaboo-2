"use client";
// "Write a review" on a product page. Reviews are checked by the shop and appear once published in the admin portal,
// so every review shown is a real one.
import { useState, type FormEvent } from "react";
import { api, ShopError } from "@/lib/api";
import { Button, Notice, TextArea, TextField, cn } from "@/components/ui/primitives";

export function ReviewForm({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    if (!rating) return setErr("Please choose 1 to 5 stars.");
    if ((body.name || "").trim().length < 2) return setErr("Please enter your name.");
    if ((body.text || "").trim().length < 5) return setErr("Please write a few words about the toy.");
    setBusy(true); setErr("");
    try { await api("/reviews", { method: "POST", body: { ...body, rating, product: slug } }); setDone(true); }
    catch (x) { setErr(x instanceof ShopError ? x.message : "Something went wrong. Please try again."); } finally { setBusy(false); }
  }
  if (done) return <Notice tone="sage" icon="check">Thank you! Your review of {name} has been sent. It will appear here once our team has checked it.</Notice>;
  if (!open) return <Button variant="secondary" onClick={() => setOpen(true)}>Write a review</Button>;
  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-card border border-line bg-surface p-5">
      <h3 className="text-lg">Review {name}</h3>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium text-ink-2">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={cn("cursor-pointer", n <= rating ? "text-honey" : "text-line-2 hover:text-honey")}>
              <input type="radio" name="stars" value={n} checked={rating === n} onChange={() => setRating(n)} className="peer sr-only" />
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" className="peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ink rounded"><path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z" fill="currentColor" /></svg>
              <span className="sr-only">{n} star{n === 1 ? "" : "s"}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="rv-name" name="name" label="Your name" maxLength={80} autoComplete="given-name" required />
        <TextField id="rv-place" name="place" label="City" optional maxLength={80} autoComplete="address-level2" />
      </div>
      <TextField id="rv-title" name="title" label="Title" optional maxLength={100} />
      <TextArea id="rv-text" name="text" label="Your review" rows={4} maxLength={600} required />
      <TextField id="rv-order" name="order_number" label="Order number" optional hint="Adds “Verified purchase” when it matches your order." maxLength={40} placeholder="ZK-…" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {err && <Notice tone="danger" icon="alert">{err}</Notice>}
      <div className="flex gap-3"><Button type="submit" busy={busy}>{busy ? "Sending…" : "Send review"}</Button><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button></div>
    </form>
  );
}
