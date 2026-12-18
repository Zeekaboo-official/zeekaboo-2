"use client";
// Admin → Inventory: stock levels (lowest first), stock value, units reserved by open orders, quick adjustments
// (also per option) with a reason, and the stock history. Every change is logged by the server.
import { useEffect, useMemo, useState } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { num, rs, when } from "@/lib/admin/labels";
import { Badge, Button, cn, fieldClass, Notice } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";
import { DataTable, ErrorBox, Loading, Modal, NoAccess, PageHeader, Pagination, Panel, SearchInput, Select, StatCard, useQueryState, type Column } from "../ui";
import type { AdminProduct } from "./products/shared";

interface Item { id: number; name: string; sku: string; stock: number; price: number; active: boolean; reserved: number | string }
interface InvPage { items: Item[]; total: number; page: number; limit: number; lowStockAlert: number; summary: { units: number | string; value: number | string; out_of_stock: number | string; low: number | string } }
interface Move { id: number; product_id: number; product: string; variant: string | null; change_qty: number; stock_after: number; reason: string; note: string; created_at: string; order_id: number | null; order_number: string | null; admin: string | null }
const REASONS: [string, string][] = [["restock", "Stock received"], ["adjustment", "Correction"], ["damaged", "Damaged / lost"], ["return", "Customer return"]];
const REASON_TEXT: Record<string, string> = { ...Object.fromEntries(REASONS), initial: "Opening stock", order: "Order", cancel: "Order cancelled", refund: "Refund (restocked)" };

export function Inventory() {
  const { can } = useAdmin();
  const qs = useQueryState();
  const tab = qs.get("tab") === "history" || qs.get("product") ? "history" : "stock";
  const q = qs.get("q"), stock = qs.get("stock"), product = qs.get("product");
  const page = Math.max(1, Number(qs.get("page", "1")) || 1);
  const allowed = can("inventory");
  const path = useMemo(() => { const p = new URLSearchParams(); if (q) p.set("q", q); if (stock) p.set("stock", stock); p.set("page", String(page)); return "/inventory?" + p; }, [q, stock, page]);
  const inv = useAdminData<InvPage>(allowed && tab === "stock" ? path : null);
  const moves = useAdminData<{ items: Move[] }>(allowed && tab === "history" ? "/inventory/movements" + (product ? `?product=${encodeURIComponent(product)}` : "") : null);
  const [adjust, setAdjust] = useState<Item | null>(null);

  if (!allowed) return <NoAccess />;
  const d = inv.data;

  const columns: Column<Item>[] = [
    { key: "name", label: "Product", mobile: "title", render: (p) => <span><span className="block font-medium">{p.name}</span><span className="block text-xs text-ink-3">{p.sku || "No SKU"}{!p.active && " · hidden"}</span></span> },
    { key: "stock", label: "In stock", align: "right", render: (p) => (
      <span className={cn("font-medium", p.stock === 0 ? "text-danger" : d && p.stock <= d.lowStockAlert ? "text-[#8a6416]" : "")}>{p.stock === 0 ? "Sold out" : p.stock}</span>
    ) },
    { key: "reserved", label: "In open orders", align: "right", render: (p) => <span className="text-ink-2">{Number(p.reserved) || "—"}</span> },
    { key: "value", label: "Stock value", align: "right", render: (p) => <span className="text-ink-2">{rs(p.stock * p.price)}</span> },
    { key: "act", label: <span className="sr-only">Actions</span>, align: "right", render: (p) => (
      <span className="inline-flex gap-1">
        <Button size="sm" variant="secondary" onClick={() => setAdjust(p)}>Adjust</Button>
        <a href={`/admin/inventory?product=${p.id}`} className="inline-flex h-9 items-center rounded-field px-2.5 text-[13px] text-ink-2 hover:bg-sand" title="Stock history"><Icon name="history" size={15} /><span className="sr-only">Stock history of {p.name}</span></a>
      </span>
    ) },
  ];

  return (
    <>
      <PageHeader title="Inventory" text="Stock levels and every stock change." />
      <div className="mb-5 flex gap-1 border-b border-line" role="tablist">
        {([["stock", "Stock levels"], ["history", "Stock history"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => qs.set({ tab: k === "history" ? "history" : null, product: null, q: null, stock: null })}
            className={cn("-mb-px border-b-2 px-4 py-2.5 text-sm", tab === k ? "border-ink font-medium text-ink" : "border-transparent text-ink-3 hover:text-ink")}>{l}</button>
        ))}
      </div>

      {tab === "stock" && (
        <>
          {d && (
            <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
              <StatCard label="Units in stock" value={num(d.summary.units)} />
              <StatCard label="Stock value" value={rs(d.summary.value)} sub="at selling price" />
              <button type="button" className="text-left" onClick={() => qs.set({ stock: "low" })}><StatCard label="Low stock" value={num(d.summary.low)} sub={`${d.lowStockAlert} or fewer left`} /></button>
              <button type="button" className="text-left" onClick={() => qs.set({ stock: "out" })}><StatCard label="Sold out" value={num(d.summary.out_of_stock)} /></button>
            </div>
          )}
          <Panel pad={false}>
            <div className="flex flex-wrap gap-2 border-b border-line p-4">
              <SearchInput value={q} onChange={(v) => qs.set({ q: v })} placeholder="Search name or SKU" className="w-full sm:w-64" />
              <Select label="Stock" value={stock} onChange={(v) => qs.set({ stock: v })} className="w-44">
                <option value="">All products</option><option value="low">Low stock</option><option value="out">Sold out</option>
              </Select>
            </div>
            {inv.error && <div className="p-4"><ErrorBox error={inv.error} retry={inv.reload} /></div>}
            {inv.loading && !d ? <div className="p-4"><Loading /></div> : d && (
              <>
                <DataTable rows={d.items} columns={columns} rowKey={(p) => p.id} href={(p) => `/admin/products/${p.id}`} caption="Stock levels"
                  empty={stock === "low" ? "No products are low on stock." : stock === "out" ? "Nothing is sold out." : "No products found."} />
                <Pagination total={d.total} limit={d.limit} page={d.page} onPage={(p) => qs.set({ page: p })} />
              </>
            )}
          </Panel>
        </>
      )}

      {tab === "history" && (
        <Panel pad={false} title={product ? <>Stock history · <span className="font-normal">{moves.data?.items[0]?.product || `product ${product}`}</span></> : "Latest 200 stock changes"}
          actions={product && <button type="button" className="text-sm text-ink-2 hover:underline" onClick={() => qs.set({ product: null, tab: "history" })}>All products</button>}>
          {moves.error && <div className="p-4"><ErrorBox error={moves.error} retry={moves.reload} /></div>}
          {moves.loading && !moves.data ? <div className="p-4"><Loading /></div> : moves.data && (
            <DataTable rows={moves.data.items} rowKey={(m) => m.id} caption="Stock history" empty="No stock changes yet."
              columns={[
                { key: "when", label: "When", render: (m) => <span className="whitespace-nowrap text-ink-2">{when(m.created_at)}</span> },
                { key: "product", label: "Product", mobile: "title", render: (m) => <span><a href={`/admin/products/${m.product_id}`} className="font-medium hover:underline">{m.product}</a>{m.variant && <span className="block text-xs text-ink-3">{m.variant}</span>}</span> },
                { key: "change", label: "Change", align: "right", render: (m) => <span className={cn("font-medium", m.change_qty > 0 ? "text-sage" : "text-danger")}>{m.change_qty > 0 ? "+" : ""}{m.change_qty}</span> },
                { key: "after", label: "Stock after", align: "right", render: (m) => m.stock_after },
                { key: "reason", label: "Reason", render: (m) => (
                  <span><Badge>{REASON_TEXT[m.reason] || m.reason}</Badge>{m.order_id && <a className="ml-2 text-xs underline" href={`/admin/orders/${m.order_id}`}>{m.order_number}</a>}
                    {m.note && m.note !== REASON_TEXT[m.reason] && <span className="block text-xs text-ink-3">{m.note}</span>}</span>
                ) },
                { key: "by", label: "By", render: (m) => <span className="text-ink-3">{m.admin || (m.order_id ? "Customer order" : "—")}</span> },
              ]} />
          )}
        </Panel>
      )}

      <AdjustModal item={adjust} onClose={() => setAdjust(null)} onDone={() => { setAdjust(null); inv.reload(); }} />
    </>
  );
}

function AdjustModal({ item, onClose, onDone }: { item: Item | null; onClose(): void; onDone(): void }) {
  const { toast } = useAdmin();
  const [change, setChange] = useState(""); const [reason, setReason] = useState("restock"); const [note, setNote] = useState("");
  const [variant, setVariant] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const [detail, setDetail] = useState<AdminProduct | null>(null);
  useEffect(() => {
    setChange(""); setReason("restock"); setNote(""); setVariant(""); setErr(""); setDetail(null);
    if (item) adminApi<AdminProduct>(`/products/${item.id}`).then(setDetail).catch(() => setDetail(null));
  }, [item]);
  const options = (detail?.variantOptions || []).filter((v) => v.active || v.stock > 0);
  const n = Number(change);
  const current = variant ? options.find((v) => String(v.id) === variant)?.stock ?? 0 : item?.stock ?? 0;
  async function save() {
    if (!item) return;
    if (!Number.isInteger(n) || n === 0) { setErr("Enter how many units to add (e.g. 5) or remove (e.g. -2)."); return; }
    if (options.length && !variant) { setErr("Choose which option the change is for."); return; }
    setBusy(true); setErr("");
    try {
      const r = await adminApi<{ stock: number }>(`/inventory/${item.id}/adjust`, { method: "POST", body: { change: n, reason, note: note.trim(), variant: variant || undefined } });
      const opt = options.find((v) => String(v.id) === variant);
      toast(`Stock of ${item.name}${opt ? ` (${opt.name})` : ""} is now ${r.stock}`); onDone();
    } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  }
  return (
    <Modal open={item !== null} onClose={onClose} title={item ? `Adjust stock · ${item.name}` : "Adjust stock"}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button busy={busy} onClick={save}>Save change</Button></>}>
      <div className="space-y-4">
        {options.length > 0 && (
          <label className="block text-sm"><span className="mb-1.5 block font-medium text-ink-2">Option</span>
            <select className={fieldClass} value={variant} onChange={(e) => setVariant(e.target.value)}>
              <option value="">Choose…</option>{options.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.stock} in stock){v.active ? "" : " – off"}</option>)}
            </select></label>
        )}
        <p className="text-sm text-ink-3">Now in stock: <b className="text-ink">{current}</b>{Number.isInteger(n) && n !== 0 && <> → after this change: <b className="text-ink">{current + n}</b></>}</p>
        <label className="block text-sm"><span className="mb-1.5 block font-medium text-ink-2">Change</span>
          <input className={fieldClass} type="number" inputMode="numeric" step={1} value={change} placeholder="e.g. 10 or -2" onChange={(e) => setChange(e.target.value)} />
          <span className="mt-1.5 block text-[13px] text-ink-3">Positive adds units, negative removes them.</span></label>
        <label className="block text-sm"><span className="mb-1.5 block font-medium text-ink-2">Reason</span>
          <select className={fieldClass} value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="block text-sm"><span className="mb-1.5 block font-medium text-ink-2">Note <span className="font-normal text-ink-3">(optional)</span></span>
          <input className={fieldClass} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Delivery from supplier, invoice 1042" /></label>
        {err && <Notice tone="danger" icon="alert">{err}</Notice>}
      </div>
    </Modal>
  );
}
