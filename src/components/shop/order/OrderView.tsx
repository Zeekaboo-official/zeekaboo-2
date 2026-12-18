"use client";
// Order page: thank-you / payment message, progress, payment status, "Pay now" for an unfinished online payment,
// bank-transfer details with the transaction ID / screenshot form, order updates and the items.
// Address: /order/<number>?t=<private key> (the key is in the confirmation email and link).
// After PayFast: "confirming your payment" checks again every few seconds (for a minute) until PayFast's signed
// confirmation has arrived – the page never says "paid" on the browser's word.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Order } from "@/lib/types";
import { api, ShopError } from "@/lib/api";
import { rs } from "@/lib/format";
import { getPending, useStore } from "@/lib/store";
import { Icon } from "@/components/ui/Icon";
import { Badge, Button, ButtonLink, Notice, TextField, cn } from "@/components/ui/primitives";
import { ToyArt } from "@/components/shop/product/ProductImage";

const STEPS: [string, string][] = [["pending", "Placed"], ["confirmed", "Confirmed"], ["packed", "Packed"], ["shipped", "On the way"], ["delivered", "Delivered"]];
const when = (d: string) => new Date(d).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });

export function OrderView({ order: o, bankAccounts, token, isNew, pay }: { order: Order; bankAccounts: string; token: string; isNew: boolean; pay: string }) {
  const { boot, orderDone, count, ready, toast } = useStore();
  const router = useRouter();
  const paid = o.payment_status === "paid";
  const [cartKept, setCartKept] = useState(false);
  const confirming = (pay === "ok" || pay === "pending") && !paid && o.payment_method === "payfast" && o.status !== "cancelled";

  useEffect(() => {
    if (!ready) return;
    const p = getPending();
    setCartKept(!paid && o.payment_method === "payfast" && Boolean(p && p.number === o.number) && count > 0);
    if (paid || o.payment_method !== "payfast") orderDone(o.number);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, paid, o.number, o.payment_method]);
  useEffect(() => {
    if (isNew) window.history.replaceState(window.history.state, "", `/order/${encodeURIComponent(o.number)}?t=${encodeURIComponent(token)}${pay ? "&pay=" + encodeURIComponent(pay) : ""}`);
  }, [isNew, o.number, token, pay]);
  // waiting for PayFast's confirmation: look again every 4 seconds, for about a minute
  const tries = useRef(0);
  useEffect(() => {
    if (!confirming) return;
    const t = setInterval(() => { if (++tries.current > 15) clearInterval(t); else router.refresh(); }, 4000);
    return () => clearInterval(t);
  }, [confirming, router]);

  const first = o.customer_name.split(" ")[0];
  let banner: ["sage" | "danger" | "honey", string, string] | null = null;
  if (o.status === "cancelled") banner = ["danger", "This order was cancelled", "Please contact us if you have any questions."];
  else if (pay === "fail" && !paid) banner = ["danger", "Payment was not completed", `Nothing was charged. Your order is saved${cartKept ? " and your toys are still in your bag" : ""} – you can try paying again below.`];
  else if ((pay === "ok" || pay === "pending") && paid) banner = ["sage", `Thank you, ${first} – payment received`, `Order ${o.number} is confirmed. We'll let you know when it ships.`];
  else if (confirming) banner = ["honey", "We're confirming your payment", "This usually takes a few seconds and this page updates by itself. Nothing is charged twice if you wait."];
  else if (isNew) banner = ["sage", `Thank you, ${first}!`, o.payment_method === "bank" ? `Order ${o.number} is saved. Please send the payment using the details below.` : `Order ${o.number} is placed. We'll call you to confirm.`];
  const stepIdx = STEPS.findIndex((s) => s[0] === o.status);
  const retry = o.payment_method === "payfast" && !paid && o.status !== "cancelled" && boot.paymentMethods.includes("payfast");
  const payStatus = ({ unpaid: o.payment_method === "cod" ? "Pay on delivery" : "Not paid yet", awaiting_verification: "We're checking your payment", paid: "Paid", failed: "Payment not completed", refunded: "Refunded" } as Record<string, string>)[o.payment_status] || o.payment_status;

  return (
    <div className="container-page pb-16 pt-10">
      {banner ? (
        <div className={cn("mb-10 rounded-card px-6 py-8 md:px-10", banner[0] === "sage" ? "bg-sage-soft" : banner[0] === "danger" ? "bg-danger-soft" : "bg-honey-soft")} role="status">
          <p className="eyebrow mb-3">Order {o.number}</p>
          <h1 className="text-[30px] md:text-[38px]">{banner[1]}</h1>
          <p className="mt-2 max-w-2xl text-[15px] text-ink-2">{banner[2]}</p>
        </div>
      ) : <div className="mb-10 border-b border-line pb-6"><p className="eyebrow mb-3">Placed {when(o.created_at)}</p><h1 className="text-[34px]">Order {o.number}</h1></div>}

      <div className="grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-16">
        <div className="space-y-10">
          <section aria-labelledby="h-ord">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h2 id="h-ord" className="text-2xl">Progress</h2><Badge tone={o.status === "cancelled" ? "danger" : o.status === "delivered" ? "sage" : "neutral"}>{o.statusLabel}</Badge></div>
            {o.status !== "cancelled" && (
              <ol className="grid grid-cols-5 gap-2" aria-label="Order progress">
                {STEPS.map(([k, label], i) => (
                  <li key={k} aria-current={i === stepIdx ? "step" : undefined} className="text-center">
                    <span className={cn("block h-1 rounded-full", i <= stepIdx ? "bg-ink" : "bg-line")} />
                    <span className={cn("mt-2 block text-xs", i <= stepIdx ? "text-ink" : "text-ink-4")}>{label}</span>
                  </li>
                ))}
              </ol>
            )}
            <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
              <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5"><dt className="text-ink-3">Placed</dt><dd>{when(o.created_at)}</dd></div>
              <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5"><dt className="text-ink-3">Payment</dt><dd>{o.paymentLabel} · <b className="font-medium">{payStatus}</b></dd></div>
              <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5"><dt className="text-ink-3">Deliver to</dt><dd>{o.customer_name}, {o.phone}<br />{o.address}, {o.city}</dd></div>
              {o.notes && <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5"><dt className="text-ink-3">Note</dt><dd>{o.notes}</dd></div>}
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              {retry && <ButtonLink href={`/pay/payfast/${encodeURIComponent(o.number)}?t=${encodeURIComponent(token)}`}><Icon name="lock" size={17} />Pay {rs(o.total)} now</ButtonLink>}
              <ButtonLink href="/contact" variant="secondary">Questions? Contact us</ButtonLink>
              {!retry && <ButtonLink href="/shop" variant="ghost">Continue shopping</ButtonLink>}
            </div>
            <p className="mt-5 text-[13px] text-ink-3">Save this page&apos;s link to check your order any time, or use <a href="/track-order" className="underline underline-offset-4">Track an order</a> with your order number and mobile number.</p>
          </section>

          {o.payment_method === "bank" && o.status !== "cancelled" && !paid && (
            <BankProof o={o} token={token} bankAccounts={bankAccounts} onSent={() => { toast("Payment details sent"); router.refresh(); }} />
          )}

          {o.events && o.events.length > 0 && (
            <section aria-labelledby="h-up">
              <h2 id="h-up" className="mb-4 text-2xl">Updates</h2>
              <ul className="space-y-3 border-l border-line pl-5">{o.events.map((ev, i) => <li key={i} className="relative text-sm"><span className="absolute -left-[25px] top-1.5 size-2 rounded-full bg-ink-4" /><p className="text-ink">{ev.message}</p><time className="text-xs text-ink-3" dateTime={new Date(ev.created_at).toISOString()}>{when(ev.created_at)}</time></li>)}</ul>
            </section>
          )}
        </div>

        <aside aria-labelledby="h-items" className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-card border border-line bg-surface p-6">
            <h2 id="h-items" className="text-xl">Items</h2>
            <ul className="mt-4 divide-y divide-line">
              {o.items.map((i, k) => (
                <li key={k} className="flex items-center gap-4 py-3">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-media bg-sand">{i.image ? <img src={i.image} alt="" className="size-full object-cover" /> : <ToyArt art="gift" className="p-1.5" />}<span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink text-[11px] text-white">{i.qty}</span></span>
                  <span className="min-w-0 flex-1"><span className="line-clamp-2 text-sm leading-snug">{i.name}</span>{i.variant_name && <span className="block text-xs text-ink-3">{i.variant_name}</span>}<span className="block text-xs text-ink-3">{i.qty} × {rs(i.price)}</span></span>
                  <span className="text-sm tabular-nums">{rs(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular-nums">{rs(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between text-berry"><dt>Discount{o.coupon_code ? ` (${o.coupon_code})` : ""}</dt><dd className="tabular-nums">− {rs(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-ink-2">Delivery</dt><dd className="tabular-nums">{o.delivery_fee ? rs(o.delivery_fee) : "Free"}</dd></div>
              {o.gift_wrap && <div className="flex justify-between"><dt className="text-ink-2">Gift wrapping{o.gift_message ? <span className="block text-xs text-ink-3">Card: “{o.gift_message}”</span> : null}</dt><dd className="tabular-nums">{o.gift_wrap_fee ? rs(o.gift_wrap_fee) : "Free"}</dd></div>}
              <div id="order-total" className="flex items-baseline justify-between border-t border-line pt-3.5"><dt className="font-medium">Total</dt><dd className="text-lg font-semibold tabular-nums">{rs(o.total)}</dd></div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}

function BankProof({ o, token, bankAccounts, onSent }: { o: Order; token: string; bankAccounts: string; onSent(): void }) {
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  async function send(e: FormEvent) {
    e.preventDefault();
    const fd = new FormData(form.current!); fd.append("t", token);
    const img = fd.get("image");
    if (!String(fd.get("ref") || "").trim() && !(img instanceof File && img.size)) { setMsg("Please enter the transaction ID or attach a screenshot."); return; }
    setBusy(true); setMsg("");
    try { await api(`/orders/${encodeURIComponent(o.number)}/proof`, { method: "POST", body: fd }); form.current?.reset(); onSent(); }
    catch (err) { setMsg(err instanceof ShopError ? err.message : "Your details could not be sent. Please try again."); }
    setBusy(false);
  }
  return (
    <section aria-labelledby="h-bank" className="rounded-card border border-line bg-surface p-6">
      <h2 id="h-bank" className="text-2xl">Pay by bank or wallet transfer</h2>
      <p className="mt-3 text-sm text-ink-2">Send <b className="font-medium">{rs(o.total)}</b> to any of these accounts and use <b className="font-medium">{o.number}</b> as the reference:</p>
      <pre className="mt-3 whitespace-pre-wrap rounded-media bg-sand p-4 font-sans text-sm">{bankAccounts}</pre>
      {o.payment_status === "awaiting_verification" && <Notice tone="sage" icon="check" className="mt-4">Thanks! We received your payment details and will confirm soon. You can send more details below if needed.</Notice>}
      <form ref={form} onSubmit={send} className="mt-5 grid gap-4 sm:grid-cols-2">
        <TextField id="pRef" name="ref" label="Transaction ID" maxLength={80} placeholder="e.g. 0123456789" />
        <div><label htmlFor="pImg" className="mb-1.5 block text-[13px] font-medium text-ink-2">Payment screenshot <span className="font-normal text-ink-3">(optional)</span></label><input id="pImg" name="image" type="file" accept="image/*" className="block w-full text-sm file:mr-3 file:h-11 file:rounded-field file:border file:border-line-2 file:bg-surface file:px-4 file:text-sm" /></div>
        <div className="sm:col-span-2"><Button type="submit" busy={busy}><Icon name="upload" size={17} />{busy ? "Sending…" : "Send payment details"}</Button></div>
        {msg && <Notice tone="danger" icon="alert" className="sm:col-span-2">{msg}</Notice>}
      </form>
    </section>
  );
}
