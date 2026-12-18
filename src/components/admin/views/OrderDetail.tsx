"use client";
// One order: items and totals, customer and delivery, update status / payment (with a note), bank-transfer
// screenshots, refunds, payment records, the PayFast messages received and the full history.
import { useState, type FormEvent } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { METHOD, ORDER_STATUS, PAY_STATUS, rs, when } from "@/lib/admin/labels";
import { Button, ButtonLink, Checkbox, Notice, SelectField, TextArea, TextField } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";
import { ErrorBox, Loading, Modal, NoAccess, PageHeader, Panel, Pill } from "../ui";

interface Order {
  id: number; number: string; status: string; payment_method: string; payment_status: string; payment_ref: string | null; customer_name: string; phone: string; email: string | null;
  city: string; address: string; notes: string | null; subtotal: number; discount: number; delivery_fee: number; total: number; coupon_code: string | null; gift_wrap?: boolean; gift_wrap_fee?: number; gift_message?: string; created_at: string; updated_at: string; shipping_method?: string | null;
}
interface Item { id: number; product_id: number | null; name: string; price: number; qty: number; slug: string | null; stock: number | null; variant_name?: string | null }
interface Detail {
  order: Order; items: Item[]; events: { message: string; created_at: string }[]; proofs: { id: number; created_at: string }[];
  history: { field: string; from_value: string | null; to_value: string; changed_by: string; note: string | null; created_at: string; admin: string | null }[];
  payments: { provider: string; amount: number; status: string; transaction_id: string | null; verified: boolean; created_at: string; updated_at: string }[];
  customer: { id: number; name: string; email: string; phone: string } | null;
  refunds: { id: number; amount: number; method: string; reference: string; reason: string; restocked: boolean; created_at: string; admin: string | null }[];
  logs: { kind: string; valid: boolean; payload: Record<string, unknown>; created_at: string }[]; methodLabel: string;
}

const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-[110px_1fr] gap-3 py-1.5 text-sm"><dt className="text-ink-3">{k}</dt><dd className="min-w-0 break-words">{children}</dd></div>
);

export function OrderDetail({ id }: { id: string }) {
  const { can, toast, confirm } = useAdmin();
  const { data: d, error, loading, reload } = useAdminData<Detail>(can("orders") ? "/orders/" + encodeURIComponent(id) : null);
  const [status, setStatus] = useState<string | null>(null);
  const [pay, setPay] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [restock, setRestock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  if (!can("orders")) return <NoAccess />;
  if (error && !d) return <><PageHeader title="Order" back={["/admin/orders", "Orders"]} /><ErrorBox error={error} retry={reload} /></>;
  if (loading || !d) return <Loading rows={8} />;
  const o = d.order;
  const st = status ?? o.status; const ps = pay ?? o.payment_status;
  const changed = st !== o.status || ps !== o.payment_status || note.trim() !== "";
  const refunded = d.refunds.reduce((s, r) => s + r.amount, 0);
  const left = o.total - refunded;
  const phone92 = o.phone.replace(/\D/g, "").replace(/^0/, "92");

  async function save(e: FormEvent) {
    e.preventDefault();
    if (st === "cancelled" && o.status !== "cancelled" && !(await confirm({ title: `Cancel order ${o.number}?`, text: "The items go back into stock and the customer is told. You can re-open it later.", yes: "Cancel order", danger: true }))) return;
    setBusy(true);
    try {
      await adminApi("/orders/" + o.id, { method: "PUT", body: { status: st, payment_status: ps, note: note.trim(), restock } });
      toast("Order updated"); setStatus(null); setPay(null); setNote(""); setRestock(false); reload();
    } catch (x) { toast(errorText(x), "error"); }
    setBusy(false);
  }

  return (
    <>
      <PageHeader back={["/admin/orders", "Orders"]} title={<>Order {o.number}</>}
        text={<span className="inline-flex flex-wrap items-center gap-2"><Pill map={ORDER_STATUS} k={o.status} /><Pill map={PAY_STATUS} k={o.payment_status} /><span>Placed {when(o.created_at)}</span></span>}
        actions={<>
          <Button variant="secondary" onClick={() => window.print()}><Icon name="file" size={16} />Print</Button>
          {phone92.length >= 11 && <ButtonLink variant="secondary" href={`https://wa.me/${phone92}?text=${encodeURIComponent(`Hi ${o.customer_name}, this is Zeekaboo about your order ${o.number}.`)}`} target="_blank" rel="noopener"><Icon name="wa" size={16} />WhatsApp</ButtonLink>}
        </>} />
      {error && <div className="mb-4"><ErrorBox error={error} retry={reload} /></div>}
      {o.payment_method === "bank" && o.payment_status === "awaiting_verification" && <Notice tone="honey" icon="bank" className="mb-6">Check your bank or wallet app for {rs(o.total)} from this customer, then set the payment to <b>Paid</b>.</Notice>}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel title={`Items (${d.items.reduce((s, i) => s + i.qty, 0)})`} pad={false}>
            <ul className="divide-y divide-line">
              {d.items.map((i) => (
                <li key={i.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    {i.product_id ? <a href={`/admin/products/${i.product_id}`} className="font-medium hover:underline">{i.name}</a> : <span className="font-medium">{i.name}</span>}
                    {i.variant_name && <span className="block text-xs text-ink-3">Option: {i.variant_name}</span>}
                    {i.product_id && <span className="block text-xs text-ink-3">{i.stock ?? 0} in stock now</span>}
                  </div>
                  <span className="tabular-nums text-ink-3">{rs(i.price)} × {i.qty}</span>
                  <span className="w-24 text-right font-medium tabular-nums">{rs(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line px-5 py-4 text-sm">
              <div className="flex justify-between"><dt className="text-ink-3">Subtotal</dt><dd className="tabular-nums">{rs(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt className="text-ink-3">Discount{o.coupon_code && <> (<span className="font-mono">{o.coupon_code}</span>)</>}</dt><dd className="tabular-nums">− {rs(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-ink-3">Delivery</dt><dd className="tabular-nums">{o.delivery_fee ? rs(o.delivery_fee) : "Free"}</dd></div>
              {o.gift_wrap && <div className="flex justify-between rounded-lg bg-coral-soft px-2 py-1.5"><dt className="font-medium">🎁 Gift wrap{o.gift_message ? <span className="block text-xs font-normal text-ink-2">Card: “{o.gift_message}”</span> : null}</dt><dd className="tabular-nums">{o.gift_wrap_fee ? rs(o.gift_wrap_fee) : "Free"}</dd></div>}
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{rs(o.total)}</dd></div>
              {refunded > 0 && <div className="flex justify-between text-[#2f5168]"><dt>Refunded</dt><dd className="tabular-nums">− {rs(refunded)}</dd></div>}
            </dl>
          </Panel>

          <div className="grid gap-6 md:grid-cols-2">
            <Panel title="Customer & delivery">
              <dl>
                <Row k="Name">{o.customer_name}</Row>
                <Row k="Mobile"><a href={`tel:${o.phone}`} className="hover:underline">{o.phone}</a></Row>
                {o.email && <Row k="Email"><a href={`mailto:${o.email}`} className="hover:underline">{o.email}</a></Row>}
                <Row k="City">{o.city}</Row>
                <Row k="Address">{o.address}</Row>
                {o.notes && <Row k="Customer note">{o.notes}</Row>}
                <Row k="Account">{d.customer ? <a href={`/admin/customers/${d.customer.id}`} className="hover:underline">Registered customer →</a> : "Guest checkout"}</Row>
              </dl>
            </Panel>
            <Panel title="Payment">
              <dl>
                <Row k="Method">{d.methodLabel || METHOD[o.payment_method] || o.payment_method}</Row>
                <Row k="Status"><Pill map={PAY_STATUS} k={o.payment_status} /></Row>
                {o.payment_ref && <Row k="Reference"><span className="font-mono text-xs">{o.payment_ref}</span></Row>}
              </dl>
              {d.payments.length > 0 && (
                <ul className="mt-3 space-y-2 border-t border-line pt-3 text-[13px]">
                  {d.payments.map((p, i) => (
                    <li key={i} className="text-ink-2">
                      <span className="font-medium">{METHOD[p.provider] || p.provider}</span> · {rs(p.amount)} · {p.status.replace(/_/g, " ")}{p.verified && <span className="text-sage"> · verified</span>}
                      {p.transaction_id && <span className="block font-mono text-xs text-ink-3">{p.transaction_id}</span>}
                      <span className="block text-xs text-ink-3">{when(p.updated_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          {d.proofs.length > 0 && (
            <Panel title="Payment screenshots">
              <div className="flex flex-wrap gap-3">
                {d.proofs.map((p) => {
                  const src = `/api/admin/orders/${o.id}/proof/${p.id}`;
                  return <a key={p.id} href={src} target="_blank" rel="noopener" className="block overflow-hidden rounded-media border border-line"><img src={src} alt={`Payment screenshot sent ${when(p.created_at)}`} className="h-40 w-auto object-contain" /></a>;
                })}
              </div>
            </Panel>
          )}

          {(can("refunds") || d.refunds.length > 0) && (
            <Panel title="Refunds & returns" actions={can("refunds") && ["paid", "refunded"].includes(o.payment_status) && left > 0 && <Button size="sm" variant="secondary" onClick={() => setRefundOpen(true)}><Icon name="plus" size={14} />Record refund</Button>}>
              {d.refunds.length ? (
                <ul className="divide-y divide-line text-sm">
                  {d.refunds.map((r) => (
                    <li key={r.id} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex justify-between gap-3"><span className="font-medium tabular-nums">{rs(r.amount)} · {r.method}</span><span className="text-xs text-ink-3">{when(r.created_at)}</span></div>
                      <p className="text-[13px] text-ink-3">{[r.reference && `Ref ${r.reference}`, r.reason, r.restocked && "items returned to stock", r.admin && `by ${r.admin}`].filter(Boolean).join(" · ")}</p>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-ink-3">{["paid", "refunded"].includes(o.payment_status) ? "No refunds recorded for this order." : "Refunds can be recorded once the order is paid. Cancel unpaid orders instead."}</p>}
              {refunded > 0 && left > 0 && <p className="mt-3 text-[13px] text-ink-3">{rs(left)} not refunded yet.</p>}
            </Panel>
          )}

          {d.logs.length > 0 && (
            <Panel title={`Payment gateway messages (${d.logs.length})`} pad={false}>
              <ul className="divide-y divide-line text-[13px]">
                {d.logs.map((l, i) => (
                  <li key={i} className="px-5 py-2.5">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-medium uppercase tracking-wide">{l.kind}</span>
                      {l.valid ? <span className="text-sage">signature verified</span> : <span className="font-medium text-danger">not verified</span>}<span className="ml-auto text-xs text-ink-3">{when(l.created_at)}</span></div>
                    {Boolean(l.payload.err_code !== undefined || l.payload.err_msg || l.payload.message) && <p className="text-ink-3">{String(l.payload.err_code ?? "")} {String(l.payload.err_msg || l.payload.message || "")}</p>}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <div className="space-y-6">
          <Panel title="Update order">
            <form onSubmit={save} className="space-y-4">
              <SelectField id="ust" label="Order status" value={st} onChange={(e) => setStatus(e.target.value)} hint="Cancelling puts the stock back automatically.">
                {Object.entries(ORDER_STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
              </SelectField>
              <SelectField id="upy" label="Payment" value={ps} onChange={(e) => setPay(e.target.value)}>
                {Object.entries(PAY_STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
              </SelectField>
              {ps === "refunded" && o.payment_status !== "refunded" && o.status !== "cancelled" && <Checkbox label="Return the items to stock (they came back)" checked={restock} onChange={(e) => setRestock(e.target.checked)} />}
              <TextField id="unote" label="Note" optional maxLength={300} placeholder="e.g. Sent with TCS, tracking 1234" value={note} onChange={(e) => setNote(e.target.value)} hint="The customer sees updates and notes on their order page." />
              <Button type="submit" busy={busy} disabled={!changed} className="w-full">Save changes</Button>
            </form>
          </Panel>
          <Panel title="Timeline">
            {d.events.length ? (
              <ol className="relative space-y-4 border-l border-line pl-5">
                {d.events.map((e, i) => (
                  <li key={i} className="relative text-sm"><span className="absolute -left-[25px] top-1.5 size-2 rounded-full bg-ink-4" aria-hidden="true" />{e.message}<time className="block text-xs text-ink-3">{when(e.created_at)}</time></li>
                ))}
              </ol>
            ) : <p className="text-sm text-ink-3">No events yet.</p>}
          </Panel>
          {d.history.length > 0 && (
            <Panel title="Status changes">
              <ul className="space-y-3 text-[13px]">
                {d.history.map((h, i) => {
                  const map = h.field === "status" ? ORDER_STATUS : PAY_STATUS;
                  return (
                    <li key={i}>
                      <span className="text-ink-3">{h.field === "status" ? "Order" : "Payment"}:</span> {(map[h.from_value || ""] || [h.from_value || "—"])[0]} → <b>{(map[h.to_value] || [h.to_value])[0]}</b>
                      <span className="block text-xs text-ink-3">{[h.admin || h.changed_by, h.note, when(h.created_at)].filter(Boolean).join(" · ")}</span>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}
        </div>
      </div>
      <RefundModal open={refundOpen} onClose={() => setRefundOpen(false)} orderId={o.id} left={left} canRestock={o.status !== "cancelled"} onDone={() => { setRefundOpen(false); reload(); }} />
    </>
  );
}

function RefundModal({ open, onClose, orderId, left, canRestock, onDone }: { open: boolean; onClose(): void; orderId: number; left: number; canRestock: boolean; onDone(): void }) {
  const { toast } = useAdmin();
  const [v, setV] = useState({ amount: "", method: "Bank transfer", reference: "", reason: "", restock: false });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr("");
    const amount = Math.round(Number(v.amount));
    if (!amount || amount < 1 || amount > left) return setErr(`Enter an amount from Rs 1 to ${rs(left)}.`);
    if (!v.method.trim()) return setErr("Say how the money was returned.");
    setBusy(true);
    try {
      const r = await adminApi<{ full: boolean }>(`/orders/${orderId}/refunds`, { method: "POST", body: { ...v, amount } });
      toast(r.full ? "Refund recorded – the order is now fully refunded" : "Refund recorded");
      setV({ amount: "", method: "Bank transfer", reference: "", reason: "", restock: false }); onDone();
    } catch (x) { setErr(errorText(x)); }
    setBusy(false);
  }
  return (
    <Modal open={open} onClose={onClose} title="Record a refund"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="refundForm" busy={busy}>Record refund</Button></>}>
      <form id="refundForm" onSubmit={submit} className="space-y-4" noValidate>
        <p className="text-sm text-ink-3">Send the money back first (bank transfer, cash or the PayFast merchant portal) — this records it. Up to {rs(left)} can still be refunded.</p>
        <TextField id="rfAmount" label="Amount (Rs)" type="number" inputMode="numeric" min={1} max={left} required value={v.amount} onChange={(e) => setV({ ...v, amount: e.target.value })} />
        <SelectField id="rfMethod" label="How it was returned" value={v.method} onChange={(e) => setV({ ...v, method: e.target.value })}>
          {["Bank transfer", "Cash", "PayFast portal", "Mobile wallet", "Store credit"].map((m) => <option key={m}>{m}</option>)}
        </SelectField>
        <TextField id="rfRef" label="Reference" optional maxLength={100} value={v.reference} onChange={(e) => setV({ ...v, reference: e.target.value })} />
        <TextArea id="rfReason" label="Reason" optional maxLength={300} rows={3} value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} />
        {canRestock && <Checkbox label="Return the items to stock (they came back)" checked={v.restock} onChange={(e) => setV({ ...v, restock: e.target.checked })} />}
        {err && <Notice tone="danger" icon="alert">{err}</Notice>}
      </form>
    </Modal>
  );
}
