"use client";
// My account: orders, addresses (add, edit, delete, default) and profile & password. /account?tab=orders|addresses|profile
// Not logged in → the login page, which comes back here afterwards.
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useLists } from "@/lib/lists";
import { rs } from "@/lib/format";
import { useBoot, useStore } from "@/lib/store";
import type { Customer, CustomerAddress } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { Badge, Button, ButtonLink, Checkbox, cn, EmptyState, Notice, SelectField, Skeleton, TextArea, TextField, type Tone } from "@/components/ui/primitives";
import { errText, linkBtn, MsgBox, type Msg } from "./shared";

const STATUS: Record<string, [string, Tone]> = {
  pending: ["Placed", "neutral"], confirmed: ["Confirmed", "sky"], packed: ["Packed", "sky"], shipped: ["On the way", "honey"], delivered: ["Delivered", "sage"], cancelled: ["Cancelled", "danger"],
};
const PAY: Record<string, string> = { unpaid: "Not paid yet", awaiting_verification: "Checking payment", paid: "Paid", failed: "Payment failed", refunded: "Refunded" };
const TABS = [["orders", "Orders", "box"], ["addresses", "Addresses", "pin"], ["profile", "Profile & password", "user"]] as const;
type Tab = (typeof TABS)[number][0];
interface OrderRow { number: string; token: string; created_at: string; items: number; total: number; status: string; payment_status: string }
const date = (d: string) => new Date(d).toLocaleDateString("en-PK", { dateStyle: "medium" });
const card = "rounded-card border border-line bg-surface";

export function AccountView() {
  const router = useRouter();
  const { resync } = useLists();
  const tabParam = useSearchParams().get("tab");
  const tab: Tab = TABS.some(([k]) => k === tabParam) ? (tabParam as Tab) : "orders";
  const [me, setMe] = useState<{ customer: Customer; addresses: CustomerAddress[] } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api<{ customer: Customer | null; addresses: CustomerAddress[] }>("/account/me").then((m) => {
      if (!m.customer) router.replace("/login?next=" + encodeURIComponent("/account" + (tabParam ? "?tab=" + tabParam : "")));
      else setMe({ customer: m.customer, addresses: m.addresses || [] });
    }).catch(() => setFailed(true));
  }, [router, tabParam]);

  async function logout() { await api("/account/logout", { method: "POST" }).catch(() => {}); resync(); router.replace("/"); router.refresh(); }

  if (failed) return <Notice tone="danger" icon="alert">We couldn&apos;t load your account. Please refresh the page.</Notice>;
  if (!me) return <div aria-label="Loading your account" className="grid gap-8 md:grid-cols-[220px_1fr]"><Skeleton className="h-40" /><Skeleton className="h-72" /></div>;
  return (
    <div className="grid gap-8 md:grid-cols-[220px_1fr] lg:gap-12">
      <aside>
        <p className="text-sm text-ink-3">Signed in as</p>
        <p className="mt-0.5 truncate font-medium">{me.customer.name}</p>
        <p className="truncate text-sm text-ink-3">{me.customer.email}</p>
        <nav aria-label="My account" className="no-scrollbar -mx-1 mt-6 flex gap-1 overflow-x-auto md:mx-0 md:flex-col">
          {TABS.map(([k, label, ic]) => (
            <a key={k} href={"/account?tab=" + k} aria-current={k === tab ? "page" : undefined}
              className={cn("flex shrink-0 items-center gap-2.5 rounded-field px-3 py-2.5 text-sm transition-colors", k === tab ? "bg-sand font-medium text-ink" : "text-ink-2 hover:bg-sand/60")}>
              <Icon name={ic} size={18} />{label}
            </a>
          ))}
          <a href="/wishlist" className="flex shrink-0 items-center gap-2.5 rounded-field px-3 py-2.5 text-sm text-ink-2 hover:bg-sand/60"><Icon name="heart" size={18} />Wishlist</a>
          <button type="button" onClick={logout} className="flex shrink-0 items-center gap-2.5 rounded-field px-3 py-2.5 text-left text-sm text-ink-2 hover:bg-sand/60"><Icon name="logout" size={18} />Log out</button>
        </nav>
      </aside>
      <section aria-label={TABS.find(([k]) => k === tab)?.[1]} className="min-w-0">
        {tab === "orders" && <Orders />}
        {tab === "addresses" && <Addresses initial={me.addresses} />}
        {tab === "profile" && <Profile c={me.customer} />}
      </section>
    </div>
  );
}

function Orders() {
  const [items, setItems] = useState<OrderRow[] | null>(null); const [err, setErr] = useState("");
  useEffect(() => { api<{ items: OrderRow[] }>("/account/orders").then((r) => setItems(r.items)).catch((e) => setErr(errText(e))); }, []);
  if (err) return <Notice tone="danger" icon="alert">{err}</Notice>;
  if (!items) return <Skeleton className="h-56" />;
  if (!items.length) return (
    <div className={card}><EmptyState icon="box" title="No orders yet" text="Orders you place while logged in will show here."><ButtonLink href="/shop">Start shopping</ButtonLink></EmptyState></div>
  );
  return (
    <>
      <h2 className="mb-5 text-2xl">Your orders</h2>
      {/* Phones: cards. Wider: table. */}
      <ul className="space-y-3 md:hidden">
        {items.map((o) => (
          <li key={o.number} className={cn(card, "p-4")}>
            <div className="flex items-start justify-between gap-3">
              <div><p className="font-medium">{o.number}</p><p className="text-sm text-ink-3">{date(o.created_at)} · {o.items || 0} item{o.items === 1 ? "" : "s"}</p></div>
              <p className="font-semibold tabular-nums">{rs(o.total)}</p>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="flex flex-wrap items-center gap-2"><Badge tone={(STATUS[o.status] || [o.status, "neutral"])[1]}>{(STATUS[o.status] || [o.status])[0]}</Badge><span className="text-xs text-ink-3">{PAY[o.payment_status] || ""}</span></span>
              <a className={linkBtn} href={`/order/${encodeURIComponent(o.number)}?t=${encodeURIComponent(o.token)}`}>View</a>
            </div>
          </li>
        ))}
      </ul>
      <div className={cn(card, "hidden overflow-hidden md:block")}>
        <table className="w-full text-sm">
          <thead className="bg-sand/60 text-left text-xs uppercase tracking-[0.08em] text-ink-3">
            <tr><th className="px-4 py-3 font-medium">Order</th><th className="px-4 py-3 font-medium">Date</th><th className="px-4 py-3 font-medium">Items</th><th className="px-4 py-3 font-medium">Total</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3"><span className="sr-only">Open</span></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((o) => (
              <tr key={o.number}>
                <td className="px-4 py-3.5 font-medium">{o.number}</td>
                <td className="px-4 py-3.5 text-ink-2">{date(o.created_at)}</td>
                <td className="px-4 py-3.5 text-ink-2">{o.items || 0}</td>
                <td className="px-4 py-3.5 tabular-nums">{rs(o.total)}</td>
                <td className="px-4 py-3.5"><Badge tone={(STATUS[o.status] || [o.status, "neutral"])[1]}>{(STATUS[o.status] || [o.status])[0]}</Badge><span className="ml-2 text-xs text-ink-3">{PAY[o.payment_status] || ""}</span></td>
                <td className="px-4 py-3.5 text-right"><ButtonLink variant="secondary" size="sm" href={`/order/${encodeURIComponent(o.number)}?t=${encodeURIComponent(o.token)}`}>View</ButtonLink></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Addresses({ initial }: { initial: CustomerAddress[] }) {
  const boot = useBoot();
  const { toast } = useStore();
  const cities = boot.settings.cities && boot.settings.cities.length ? boot.settings.cities : ["Karachi"];
  const [items, setItems] = useState(initial);
  const [edit, setEdit] = useState<CustomerAddress | null>(null);
  const blank = useCallback((n: number) => ({ label: "Home", name: "", phone: "", city: cities.includes("Karachi") ? "Karachi" : cities[0], address: "", is_default: !n }), [cities]);
  const [v, setV] = useState(blank(initial.length));
  const [msg, setMsg] = useState<Msg>(null); const [busy, setBusy] = useState(false);
  const armed = useRef<{ id: number; at: number } | null>(null);

  const startEdit = (a: CustomerAddress | null) => { setEdit(a); setMsg(null); setV(a ? { label: a.label, name: a.name, phone: a.phone, city: a.city, address: a.address, is_default: a.is_default } : blank(items.length)); };
  // Two-click delete without a browser pop-up
  async function del(id: number) {
    const now = Date.now();
    if (!armed.current || armed.current.id !== id || now - armed.current.at > 4000) { armed.current = { id, at: now }; toast("Click Delete again to remove this address"); return; }
    armed.current = null;
    try { const r = await api<{ items: CustomerAddress[] }>("/account/addresses/" + id, { method: "DELETE" }); toast("Address deleted"); setItems(r.items); if (edit?.id === id) startEdit(null); }
    catch (e) { toast(errText(e)); }
  }
  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      const r = await api<{ items: CustomerAddress[] }>("/account/addresses" + (edit ? "/" + edit.id : ""), { method: edit ? "PUT" : "POST", body: v });
      toast("Address saved"); setItems(r.items); setEdit(null); setV(blank(r.items.length));
    } catch (err) { setMsg({ ok: false, text: errText(err) }); }
    setBusy(false);
  }
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });

  return (
    <>
      <h2 className="mb-5 text-2xl">Addresses</h2>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <ul className="space-y-3">
          {items.length ? items.map((x) => (
            <li key={x.id} className={cn(card, "p-5", edit?.id === x.id && "border-ink")}>
              <div className="flex items-center gap-2"><p className="font-medium">{x.label}</p>{x.is_default && <Badge tone="sage">Default</Badge>}</div>
              <p className="mt-1.5 text-sm leading-6 text-ink-2">{x.name} · {x.phone}<br />{x.address}, {x.city}</p>
              <div className="mt-3 flex gap-4"><button className={linkBtn} type="button" onClick={() => startEdit(x)}>Edit</button><button className={cn(linkBtn, "text-danger")} type="button" onClick={() => del(x.id)}>Delete</button></div>
            </li>
          )) : <li className={cn(card, "p-5 text-sm text-ink-3")}>No saved addresses yet. Add one and it will be filled in for you at checkout.</li>}
        </ul>
        <form className={cn(card, "space-y-4 p-5 sm:p-6")} onSubmit={save} noValidate>
          <h3 className="text-lg">{edit ? "Edit address" : "Add an address"}</h3>
          <TextField id="aLabel" label="Label" maxLength={40} placeholder="Home, Office…" value={v.label} onChange={set("label")} />
          <TextField id="aName" label="Full name" autoComplete="name" maxLength={80} required value={v.name} onChange={set("name")} />
          <TextField id="aPhone" label="Mobile number" type="tel" inputMode="tel" placeholder="03xx xxxxxxx" required value={v.phone} onChange={set("phone")} />
          <SelectField id="aCity" label="City" value={v.city} onChange={set("city")}>{cities.map((c) => <option key={c}>{c}</option>)}</SelectField>
          <TextArea id="aAddr" label="Full address" maxLength={300} placeholder="House no., street, area, landmark" required value={v.address} onChange={set("address")} />
          <Checkbox label="Use as my default address" checked={v.is_default} onChange={(e) => setV({ ...v, is_default: e.target.checked })} />
          <div className="flex gap-3 pt-1">
            <Button type="submit" busy={busy}>{busy ? "Saving…" : edit ? "Save address" : "Add address"}</Button>
            {edit && <Button variant="secondary" onClick={() => startEdit(null)}>Cancel</Button>}
          </div>
          <MsgBox msg={msg} className="mt-0" />
        </form>
      </div>
    </>
  );
}

function Profile({ c }: { c: Customer }) {
  const [name, setName] = useState(c.name); const [phone, setPhone] = useState(c.phone || "");
  const [pm, setPm] = useState<Msg>(null); const [pBusy, setPBusy] = useState(false);
  const [cur, setCur] = useState(""); const [nw, setNw] = useState("");
  const [wm, setWm] = useState<Msg>(null); const [wBusy, setWBusy] = useState(false);
  async function saveProfile(e: FormEvent) {
    e.preventDefault(); setPBusy(true);
    try { await api("/account/profile", { method: "PUT", body: { name, phone } }); setPm({ ok: true, text: "Saved" }); } catch (err) { setPm({ ok: false, text: errText(err) }); }
    setPBusy(false);
  }
  async function savePassword(e: FormEvent) {
    e.preventDefault();
    if (nw.length < 8) return setWm({ ok: false, text: "New password must be at least 8 characters." });
    setWBusy(true);
    try { await api("/account/password", { method: "PUT", body: { current: cur, next: nw } }); setCur(""); setNw(""); setWm({ ok: true, text: "Password changed" }); } catch (err) { setWm({ ok: false, text: errText(err) }); }
    setWBusy(false);
  }
  return (
    <>
      <h2 className="mb-5 text-2xl">Profile & password</h2>
      <div className="grid gap-6 lg:grid-cols-2">
        <form className={cn(card, "space-y-4 p-5 sm:p-6")} onSubmit={saveProfile} noValidate>
          <h3 className="text-lg">Your details</h3>
          <TextField id="pName" label="Full name" autoComplete="name" maxLength={80} required value={name} onChange={(e) => setName(e.target.value)} />
          <TextField id="pPhone" label="Mobile number" type="tel" inputMode="tel" placeholder="03xx xxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <TextField id="pEmail" label="Email" type="email" disabled value={c.email} hint="To change your email, please contact us." readOnly />
          <Button type="submit" busy={pBusy}>{pBusy ? "Saving…" : "Save details"}</Button>
          <MsgBox msg={pm} className="mt-0" />
        </form>
        <form className={cn(card, "space-y-4 p-5 sm:p-6")} onSubmit={savePassword} noValidate>
          <h3 className="text-lg">Change password</h3>
          <TextField id="pw0" label="Current password" type="password" autoComplete="current-password" required value={cur} onChange={(e) => setCur(e.target.value)} />
          <TextField id="pw1" label="New password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters." value={nw} onChange={(e) => setNw(e.target.value)} />
          <Button type="submit" busy={wBusy}>{wBusy ? "Saving…" : "Change password"}</Button>
          <MsgBox msg={wm} className="mt-0" />
        </form>
      </div>
    </>
  );
}
