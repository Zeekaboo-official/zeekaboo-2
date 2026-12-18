"use client";
// Checkout on one page: contact, delivery address, payment, and the order summary (with discount code).
// Prices, delivery fee and discount always come from the server (POST /api/cart/quote); the order is placed with
// POST /api/orders. Rules:
//  • Online payment (PayFast) is offered first when it is set up. The bag is kept until PayFast confirms payment.
//  • Cash on delivery / bank transfer: the bag is emptied and the order page opens.
//  • One key per checkout visit, so an order sent twice is placed once.
//  • Logged-in customers get their details and saved addresses filled in; guests' details are remembered on this device.
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ShopError } from "@/lib/api";
import { rs } from "@/lib/format";
import { getPending, lineKey, setPending, useStore } from "@/lib/store";
import type { Customer, CustomerAddress, PaymentOption } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { Button, ButtonLink, EmptyState, Notice, Skeleton, TextArea, cn, fieldClass } from "@/components/ui/primitives";
import { ToyArt } from "@/components/shop/product/ProductImage";

interface QuoteLine { id: number; variant?: number | null; variant_name?: string; name: string; price: number; qty: number; stock: number; image?: string }
interface Quote { lines: QuoteLine[]; subtotal: number; discount: number; deliveryFee: number; giftWrapFee?: number; total: number; couponError?: string }
type Fields = { first_name: string; last_name: string; email: string; phone: string; province: string; city: string; area: string; street: string; house: string; postal_code: string; notes: string };

const PROVINCES = ["Sindh", "Punjab", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory", "Gilgit-Baltistan", "Azad Jammu & Kashmir"];
const CITY_PROVINCE: Record<string, string> = { Karachi: "Sindh", Hyderabad: "Sindh", Sukkur: "Sindh", Lahore: "Punjab", Rawalpindi: "Punjab", Faisalabad: "Punjab", Multan: "Punjab", Sialkot: "Punjab", Gujranwala: "Punjab", Bahawalpur: "Punjab", Islamabad: "Islamabad Capital Territory", Peshawar: "Khyber Pakhtunkhwa", Abbottabad: "Khyber Pakhtunkhwa", Quetta: "Balochistan", Gilgit: "Gilgit-Baltistan", Muzaffarabad: "Azad Jammu & Kashmir" };
const TITLE: Record<PaymentOption["id"], [string, string, string]> = {
  online: ["Card or wallet", "Visa, Mastercard, JazzCash, Easypaisa or bank account – via PayFast", "card"],
  cod: ["Cash on delivery", "Pay in cash when your order arrives", "cash"],
  bank: ["Bank transfer", "Send the amount to our account, then share the transaction ID", "bank"],
};
const PHONE = /^(\+92|0092|92|0)?3\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const split = (n: string) => { const p = String(n || "").trim().split(/\s+/); return { first_name: p[0] || "", last_name: p.slice(1).join(" ") }; };
const newKey = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2));

function Step({ n, id, title, children }: { n: number; id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-b border-line pb-10 pt-10 first:pt-0 last:border-0">
      <h2 id={id} className="mb-6 flex items-center gap-3 text-2xl"><span className="grid size-7 place-items-center rounded-full bg-ink font-sans text-[13px] font-medium text-white">{n}</span>{title}</h2>
      {children}
    </section>
  );
}

export function Checkout() {
  const { boot, lines, ready, items, cartSig, cartItems, clear, openCart, syncInfo } = useStore();
  const router = useRouter();
  const S = boot.settings; const D = S.delivery;
  const options: PaymentOption[] = boot.paymentOptions || boot.paymentMethods.map((m) => ({ id: m === "payfast" ? "online" : m, method: m, available: true }));
  const usable = options.filter((o) => o.available);
  const cities = S.cities && S.cities.length ? S.cities : ["Karachi"];
  const provinces = boot.provinces && boot.provinces.length ? boot.provinces : PROVINCES;

  const [f, setF] = useState<Fields>({ first_name: "", last_name: "", email: "", phone: "", province: "Sindh", city: cities.includes("Karachi") ? "Karachi" : cities[0], area: "", street: "", house: "", postal_code: "", notes: "" });
  const [bad, setBad] = useState<Record<string, boolean>>({});
  const [me, setMe] = useState<{ customer: Customer | null; addresses: CustomerAddress[] }>({ customer: null, addresses: [] });
  const [saveAddr, setSaveAddr] = useState(false);
  const [pay, setPay] = useState<PaymentOption["id"] | "">((usable.find((o) => o.id === "online") || usable[0])?.id || "");
  const [coupon, setCoupon] = useState(""); const [couponInput, setCouponInput] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null); const [quoteErr, setQuoteErr] = useState("");
  const wrapOffer = boot.settings.giftWrap || null;
  const [wrap, setWrap] = useState(false); const [wrapMsg, setWrapMsg] = useState("");
  const [busy, setBusy] = useState(false); const [formErr, setFormErr] = useState("");
  const [pend, setPend] = useState<ReturnType<typeof getPending>>(null);
  const orderKey = useRef("");
  const refs = useRef<Record<string, HTMLInputElement | HTMLSelectElement | null>>({});

  useEffect(() => {
    if (!orderKey.current) orderKey.current = newKey();
    let saved: Partial<Fields> = {};
    try { saved = JSON.parse(localStorage.getItem("zk-customer") || "{}") || {}; } catch { /* ignore */ }
    const apply = (x: Partial<Fields>) => setF((old) => {
      const n = { ...old, ...Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined && v !== null)) } as Fields;
      if (!cities.includes(n.city)) n.city = old.city;
      if (!x.province && CITY_PROVINCE[n.city]) n.province = CITY_PROVINCE[n.city];
      return n;
    });
    apply(saved);
    api<{ customer: Customer | null; addresses: CustomerAddress[] }>("/account/me").then((m) => {
      setMe({ customer: m.customer, addresses: m.addresses || [] });
      if (!m.customer) return;
      const addrs = m.addresses || [];
      const def = addrs.find((a) => a.is_default) || addrs[0];
      setSaveAddr(!addrs.length);
      apply(def ? { ...split(def.name), phone: def.phone, city: def.city, street: saved.street || def.address, email: m.customer.email }
        : { ...(saved.first_name ? {} : split(m.customer.name)), phone: saved.phone || m.customer.phone, email: m.customer.email });
    }).catch(() => { /* guest checkout still works */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (ready) { const p = getPending(); setPend(p && p.sig === cartSig() ? p : null); } }, [ready, items, cartSig]);

  const itemsKey = JSON.stringify(items);
  const refresh = useCallback(async () => {
    const list = cartItems();
    if (!list.length) return;
    try {
      const q = await api<Quote>("/cart/quote", { method: "POST", body: { items: list, city: f.city, coupon, gift_wrap: wrap } });
      setQuote(q); setQuoteErr(""); syncInfo(q.lines);
    } catch (e) { setQuoteErr(e instanceof ShopError ? e.message : "Your total could not be worked out."); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, f.city, coupon, wrap, syncInfo, cartItems]);
  useEffect(() => { if (ready) refresh(); }, [ready, refresh]);

  const set = (k: keyof Fields, v: string) => { setF((o) => ({ ...o, [k]: v })); if (bad[k]) setBad((b) => ({ ...b, [k]: false })); };
  const chooseCity = (city: string) => setF((o) => ({ ...o, city, province: CITY_PROVINCE[city] || o.province }));
  const chooseSaved = (id: string) => {
    const a = me.addresses.find((x) => String(x.id) === id); if (!a) return;
    setF((o) => ({ ...o, ...split(a.name), phone: a.phone, street: a.address, ...(cities.includes(a.city) ? { city: a.city, province: CITY_PROVINCE[a.city] || o.province } : {}) }));
    setSaveAddr(false);
  };
  const sel = options.find((o) => o.id === pay);
  const method = sel?.method || "";
  const stockIssues = quote ? quote.lines.filter((l) => l.qty > l.stock) : [];

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || !quote || !sel) return;
    const phone = f.phone.replace(/[\s-]/g, "");
    const v = (k: keyof Fields) => f[k].trim();
    const checks: [keyof Fields, boolean][] = [
      ["first_name", v("first_name").length >= 2], ["last_name", v("last_name").length >= 1], ["email", EMAIL.test(v("email"))],
      ["phone", PHONE.test(phone)], ["province", Boolean(v("province"))], ["area", v("area").length >= 2],
      ["street", v("street").length >= 3], ["postal_code", !v("postal_code") || /^\d{5}$/.test(v("postal_code"))],
    ];
    const wrong = Object.fromEntries(checks.filter(([, ok]) => !ok).map(([k]) => [k, true]));
    setBad(wrong);
    const firstBad = checks.find(([, ok]) => !ok);
    if (firstBad) { refs.current[firstBad[0]]?.focus(); return; }
    const customer = { first_name: v("first_name"), last_name: v("last_name"), email: v("email"), phone, country: "Pakistan", province: v("province"), city: f.city, area: v("area"), street: v("street"), house: v("house"), postal_code: v("postal_code"), notes: v("notes") };
    try { localStorage.setItem("zk-customer", JSON.stringify({ ...customer, notes: undefined })); } catch { /* private mode */ }
    setBusy(true); setFormErr("");
    try {
      const r = await api<{ next: string; number?: string }>("/orders", { method: "POST", body: { customer, items: cartItems(), coupon, gift_wrap: wrap, gift_message: wrap ? wrapMsg.trim() : "", payment_option: sel.id, payment_method: sel.method, idempotency_key: orderKey.current } });
      if (me.customer && saveAddr) {
        const address = [customer.house, customer.street, customer.area].filter(Boolean).join(", ");
        await api("/account/addresses", { method: "POST", body: { label: "Home", name: `${customer.first_name} ${customer.last_name}`, phone, city: customer.city, address } }).catch(() => {});
      }
      if (r.next.startsWith("/pay/")) {
        setPending({ number: r.number || decodeURIComponent(r.next.split("/")[3].split("?")[0]), next: r.next, sig: cartSig() });
        window.location.assign(r.next);
      } else {
        clear(); setPending(null);
        router.replace(r.next + "&new=1");
      }
    } catch (err) {
      setBusy(false);
      const m = err instanceof ShopError ? err : null;
      setFormErr(m?.message || "Your order could not be placed. Please try again.");
      if (m && (m.status === 409 || /stock|available|choose an option/i.test(m.message))) refresh();
    }
  }

  if (!ready) return <div className="container-page py-10"><Skeleton className="h-[480px]" /></div>;
  if (!lines.length) return (
    <div className="container-page pt-8">
      <h1 className="text-[36px] md:text-[44px]">Checkout</h1>
      <EmptyState icon="bag" title="Your bag is empty" text="Add some toys first, then come back to check out."><ButtonLink href="/shop">Shop toys</ButtonLink></EmptyState>
    </div>
  );

  const field = (k: keyof Fields, label: React.ReactNode, err: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string, optional = false) => (
    <div>
      <label htmlFor={"c-" + k} className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}{optional && <span className="font-normal text-ink-3"> (optional)</span>}</label>
      <input id={"c-" + k} ref={(el) => { refs.current[k] = el; }} value={f[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={bad[k] || undefined} aria-describedby={bad[k] ? `c-${k}-err` : hint ? `c-${k}-hint` : undefined} className={fieldClass} {...props} />
      {bad[k] ? <p className="mt-1.5 text-[13px] text-danger" id={`c-${k}-err`}>{err}</p> : hint ? <p className="mt-1.5 text-[13px] text-ink-3" id={`c-${k}-hint`}>{hint}</p> : null}
    </div>
  );
  const info = Object.fromEntries(lines.map((l) => [l.key, l]));
  const fee = (n: number) => (n ? rs(n) : "Free");

  return (
    <div className="container-page pb-16 pt-8">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <h1 className="text-[36px] md:text-[44px]">Checkout</h1>
        <p className="flex items-center gap-2 text-sm text-ink-3"><Icon name="lock" size={16} />Secure checkout</p>
      </div>
      <form onSubmit={submit} noValidate className="grid gap-12 lg:grid-cols-[1fr_420px] lg:gap-16">
        <div>
          {pend && (
            <Notice tone="honey" icon="alert" className="mb-8">
              <p>You already placed order <b>{pend.number}</b> for these toys, but the online payment was not finished.</p>
              <p className="mt-3 flex flex-wrap items-center gap-3"><ButtonLink href={pend.next} size="sm">Pay for order {pend.number}</ButtonLink><span>Or place a new order below – for example to pay cash on delivery.</span></p>
            </Notice>
          )}
          <div className="mb-8 rounded-card bg-sand/60 px-5 py-4 text-sm text-ink-2">
            {me.customer ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>Logged in as <b className="font-medium text-ink">{me.customer.name}</b> · <a href="/account" className="underline underline-offset-4">My account</a></span>
                {me.addresses.length > 1 && (
                  <label className="flex items-center gap-2"><span className="sr-only">Saved address</span>
                    <select defaultValue={String((me.addresses.find((a) => a.is_default) || me.addresses[0]).id)} onChange={(e) => chooseSaved(e.target.value)} className={cn(fieldClass, "h-10 w-auto text-sm")}>
                      {me.addresses.map((a) => <option key={a.id} value={a.id}>{a.label} – {a.address}, {a.city}</option>)}
                    </select></label>
                )}
              </div>
            ) : <span>Have an account? <a href="/login?next=%2Fcheckout" className="font-medium text-ink underline underline-offset-4">Log in</a> for faster checkout – or continue as a guest.</span>}
          </div>

          <Step n={1} id="h-contact" title="Contact">
            <div className="grid gap-5 sm:grid-cols-2">
              {field("first_name", "First name", "Please enter your first name", { autoComplete: "given-name", maxLength: 60, required: true })}
              {field("last_name", "Last name", "Please enter your last name", { autoComplete: "family-name", maxLength: 60, required: true })}
              {field("email", "Email address", "Please enter a valid email address", { type: "email", autoComplete: "email", maxLength: 120, required: true }, "Your order confirmation is sent here.")}
              {field("phone", "Mobile number", "Please enter a valid Pakistani mobile number (03xx xxxxxxx)", { type: "tel", inputMode: "tel", placeholder: "03xx xxxxxxx", autoComplete: "tel", required: true }, "We call you on this number about your delivery.")}
            </div>
          </Step>

          <Step n={2} id="h-ship" title="Delivery address">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="c-city" className="mb-1.5 block text-[13px] font-medium text-ink-2">City</label>
                <select id="c-city" value={f.city} onChange={(e) => chooseCity(e.target.value)} className={fieldClass}>{cities.map((c) => <option key={c}>{c}</option>)}</select>
              </div>
              <div>
                <label htmlFor="c-province" className="mb-1.5 block text-[13px] font-medium text-ink-2">Province</label>
                <select id="c-province" ref={(el) => { refs.current.province = el; }} value={f.province} onChange={(e) => set("province", e.target.value)} aria-invalid={bad.province || undefined} required className={fieldClass}>
                  <option value="">Choose province</option>{provinces.map((p) => <option key={p}>{p}</option>)}
                </select>
                {bad.province && <p className="mt-1.5 text-[13px] text-danger">Please choose your province</p>}
              </div>
              {field("area", "Area", "Please enter your area", { autoComplete: "address-level3", maxLength: 120, placeholder: "e.g. Gulshan-e-Iqbal Block 13", required: true })}
              {field("street", "Street address", "Please enter your street address", { autoComplete: "address-line1", maxLength: 200, placeholder: "Street, road, nearby landmark", required: true })}
              {field("house", "House / apartment no.", "", { autoComplete: "address-line2", maxLength: 80, placeholder: "House 12, Flat B-4" }, undefined, true)}
              {field("postal_code", "Postal code", "Postal code should be 5 digits", { inputMode: "numeric", autoComplete: "postal-code", maxLength: 5, placeholder: "75300" }, undefined, true)}
              <TextArea id="c-notes" wrap="sm:col-span-2" label="Delivery instructions" optional maxLength={300} placeholder="Best time to deliver, call before coming…" value={f.notes} onChange={(e) => set("notes", e.target.value)} className="min-h-20" />
            </div>
            <p className="mt-5 flex items-center gap-2 text-sm text-ink-3"><Icon name="truck" size={17} />Standard delivery · Karachi {fee(D.karachiFee)} ({D.karachiDays}) · other cities {fee(D.otherFee)} ({D.otherDays}){D.freeOver ? ` · free over ${rs(D.freeOver)}` : ""}</p>
            {wrapOffer && (
              <div className="mt-6 rounded-2xl bg-coral-soft p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} className="mt-1 size-[18px] accent-cobalt" />
                  <span><span className="flex items-center gap-2 font-semibold"><Icon name="gift" size={18} />Gift wrap this order</span><span className="text-sm text-ink-3">Wrapped by our team with a handwritten card · {wrapOffer.fee ? rs(wrapOffer.fee) : "Free"}</span></span>
                </label>
                {wrap && <TextArea id="c-giftmsg" wrap="mt-3" label="Message for the card" optional maxLength={300} rows={2} placeholder="Happy birthday, Ali! Love, Sara" value={wrapMsg} onChange={(e) => setWrapMsg(e.target.value)} />}
              </div>
            )}
            {me.customer && <label className="mt-4 flex items-center gap-3 text-sm text-ink-2"><input type="checkbox" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} className="size-4 accent-cobalt" />Save this address to my account</label>}
          </Step>

          <Step n={3} id="h-pay" title="Payment">
            {usable.length ? (
              <div role="radiogroup" aria-labelledby="h-pay" className="divide-y divide-line overflow-hidden rounded-card border border-line">
                {options.map((o) => (
                  <div key={o.id} className={cn("bg-surface", pay === o.id && "bg-sand/40")}>
                    <label className={cn("flex cursor-pointer items-center gap-4 px-5 py-4", !o.available && "cursor-not-allowed opacity-60")}>
                      <input type="radio" name="pay" value={o.id} checked={pay === o.id} disabled={!o.available} onChange={() => setPay(o.id)} className="size-[18px] accent-cobalt" />
                      <span className="flex-1"><span className="block text-[15px] font-medium">{TITLE[o.id][0]}</span><span className="block text-[13px] text-ink-3">{o.available ? TITLE[o.id][1] : "Not available yet – coming soon."}</span></span>
                      <Icon name={TITLE[o.id][2]} size={22} className="text-ink-3" />
                    </label>
                    {o.available && pay === o.id && (
                      <div className="px-5 pb-5 pl-[54px] text-sm leading-6 text-ink-2">
                        {o.id === "online" && <p>After placing your order you go to <b className="font-medium">PayFast&apos;s secure payment page</b> to pay. Your card details are entered there only – Zeekaboo never sees or stores them. Your order is marked <b className="font-medium">Paid</b> only after PayFast confirms the payment.</p>}
                        {o.id === "cod" && <p>Pay in cash to the rider when your order arrives. Your order is confirmed straight away.</p>}
                        {o.id === "bank" && <><p>Send the order total to one of these accounts, with your order number as the reference:</p><pre className="my-3 whitespace-pre-wrap rounded-media bg-surface p-3 font-sans text-[13px]">{boot.bankAccounts}</pre><p>After placing the order, add the transaction ID or a screenshot on your order page.</p></>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : <Notice tone="danger" icon="alert">Online ordering is paused right now. Please try again later or contact us.</Notice>}
          </Step>
        </div>

        <aside aria-labelledby="h-sum" className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-card border border-line bg-surface p-6">
            <h2 id="h-sum" className="text-xl">Order summary</h2>
            {quoteErr ? (
              <div className="mt-5 space-y-4"><Notice tone="danger" icon="alert">{quoteErr}</Notice><div className="flex gap-3"><Button variant="secondary" onClick={refresh}>Try again</Button><Button variant="ghost" onClick={openCart}>Edit bag</Button></div></div>
            ) : !quote ? <Skeleton className="mt-5 h-60" /> : (
              <>
                <ul className="mt-5 max-h-[340px] divide-y divide-line overflow-y-auto">
                  {quote.lines.map((l) => { const i = info[lineKey(l.id, l.variant)]; return (
                    <li key={lineKey(l.id, l.variant)} className="flex items-center gap-4 py-3">
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-media bg-sand">
                        {l.image || i?.image ? <img src={l.image || i?.image} alt="" className="size-full object-cover" /> : <ToyArt art={i?.art || "gift"} className="p-1.5" />}
                        <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink text-[11px] text-white">{l.qty}</span>
                      </span>
                      <span className="min-w-0 flex-1"><span className="line-clamp-2 text-sm leading-snug">{l.name}</span>{l.variant_name && <span className="block text-xs text-ink-3">{l.variant_name}</span>}</span>
                      <span className="text-sm tabular-nums">{rs(l.price * l.qty)}</span>
                    </li>); })}
                </ul>
                {stockIssues.map((l) => <Notice key={lineKey(l.id, l.variant)} tone="danger" icon="alert" className="mt-3">{l.stock > 0 ? `Only ${l.stock} of "${l.name}" left.` : `"${l.name}" is out of stock.`} Please update your bag.</Notice>)}
                <div className="mt-5 flex gap-2 border-t border-line pt-5">
                  <label className="sr-only" htmlFor="c-code">Discount code</label>
                  <input id="c-code" className={cn(fieldClass, "h-10 text-sm uppercase placeholder:normal-case")} placeholder="Discount code" maxLength={40} value={couponInput} onChange={(e) => setCouponInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setCoupon(couponInput.trim().toUpperCase()); } }} />
                  <Button size="sm" variant="secondary" className="h-10" onClick={() => setCoupon(couponInput.trim().toUpperCase())}>{coupon ? "Change" : "Apply"}</Button>
                </div>
                {quote.couponError ? <p className="mt-2 text-[13px] text-danger" role="alert">{quote.couponError}</p> : coupon && quote.discount ? <p className="mt-2 flex items-center gap-1.5 text-[13px] text-sage"><Icon name="check" size={15} />Code {coupon} applied</p> : null}
                <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
                  <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular-nums">{rs(quote.subtotal)}</dd></div>
                  {quote.discount > 0 && <div className="flex justify-between text-coral-ink"><dt>Discount</dt><dd className="tabular-nums">− {rs(quote.discount)}</dd></div>}
                  <div className="flex justify-between"><dt className="text-ink-2">Delivery ({f.city})</dt><dd className="tabular-nums">{quote.deliveryFee ? rs(quote.deliveryFee) : "Free"}</dd></div>
                  {wrap && quote.giftWrapFee !== undefined && <div className="flex justify-between"><dt className="text-ink-2">Gift wrapping</dt><dd className="tabular-nums">{quote.giftWrapFee ? rs(quote.giftWrapFee) : "Free"}</dd></div>}
                  <div id="order-total" className="flex items-baseline justify-between border-t border-line pt-4 text-base"><dt className="font-medium">Total</dt><dd className="text-xl font-semibold tabular-nums">{rs(quote.total)}</dd></div>
                </dl>
                {D.freeOver > 0 && quote.deliveryFee > 0 && <p className="mt-3 text-[13px] text-ink-3">Add {rs(D.freeOver - (quote.subtotal - quote.discount))} more for free delivery.</p>}
                <Button type="submit" size="lg" className="mt-6 w-full" busy={busy} disabled={!usable.length || stockIssues.length > 0}>
                  {busy ? (method === "payfast" ? "Taking you to PayFast…" : "Placing your order…") : method === "payfast" ? `Continue to pay ${rs(quote.total)}` : "Place order"}
                </Button>
                <p className="mt-3 text-center text-xs text-ink-3">{method === "payfast" ? "You'll pay on PayFast's secure page. We never see your card details." : method === "bank" ? "Our account details are shown again on your order page." : "Pay in cash when your order arrives."}</p>
                {formErr && <Notice tone="danger" icon="alert" className="mt-4">{formErr}</Notice>}
                <button type="button" onClick={openCart} className="mt-4 w-full text-center text-[13px] text-ink-3 underline underline-offset-4 hover:text-ink">Edit bag</button>
              </>
            )}
          </div>
        </aside>
      </form>
    </div>
  );
}
