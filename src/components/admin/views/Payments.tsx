"use client";
// Payments: one record per order (Cash on Delivery, bank transfer, PayFast) with its verified state, and the raw
// messages the payment gateway sent (secrets are removed by the server before they reach this page).
import { useState } from "react";
import { useAdminData } from "@/lib/admin/api";
import { METHOD, ORDER_STATUS, num, rs, when } from "@/lib/admin/labels";
import { Badge, cn } from "@/components/ui/primitives";
import { useAdmin } from "../AdminProvider";
import { DataTable, ErrorBox, Loading, NoAccess, PageHeader, Pagination, Pill, SearchInput, Select, StatCard, useQueryState, type Column } from "../ui";

interface Pay { id: number; order_id: number; number: string; customer_name: string; order_status: string; provider: string; amount: number; currency: string; status: string; transaction_id: string | null; verified: boolean; created_at: string; updated_at: string; messages: number; invalid_messages: number }
interface List { items: Pay[]; total: number; page: number; limit: number; summary: { provider: string; status: string; n: number; amount: number | string }[] }
interface Log { id: number; order_id: number | null; number: string | null; provider: string; kind: string; valid: boolean; payload: Record<string, unknown>; created_at: string }
interface Logs { items: Log[]; page: number; limit: number }

const STATUS_TONE: Record<string, "sage" | "honey" | "danger" | "sky" | "neutral"> = { paid: "sage", pending: "neutral", awaiting_verification: "honey", failed: "danger", refunded: "sky", cancelled: "neutral" };
const label = (s: string) => s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export function Payments() {
  const { can } = useAdmin();
  const { get, set } = useQueryState();
  const tab = get("tab") === "logs" ? "logs" : "payments";
  if (!can("payments")) return <NoAccess />;
  return (
    <>
      <PageHeader title="Payments" text="Every payment record and every message received from the payment gateway." />
      <div role="tablist" aria-label="Payments" className="mb-5 flex gap-1 border-b border-line">
        {([["payments", "Payments"], ["logs", "Gateway messages"]] as const).map(([k, l]) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => set({ tab: k === "payments" ? null : k, q: null, provider: null, status: null, verified: null, invalid: null })}
            className={cn("-mb-px border-b-2 px-4 py-2.5 text-sm", tab === k ? "border-ink font-medium text-ink" : "border-transparent text-ink-3 hover:text-ink")}>{l}</button>
        ))}
      </div>
      {tab === "payments" ? <PaymentList /> : <LogList />}
    </>
  );
}

function PaymentList() {
  const { get, set } = useQueryState();
  const page = Math.max(1, Number(get("page", "1")) || 1);
  const qs = new URLSearchParams();
  for (const k of ["q", "provider", "status", "verified"]) if (get(k)) qs.set(k, get(k));
  if (page > 1) qs.set("page", String(page));
  const { data, error, loading, reload } = useAdminData<List>("/payments" + (qs.toString() ? "?" + qs : ""));
  const sum = (pred: (s: List["summary"][number]) => boolean) => (data?.summary || []).filter(pred).reduce((a, s) => ({ n: a.n + s.n, amount: a.amount + Number(s.amount) }), { n: 0, amount: 0 });
  const paid = sum((s) => s.status === "paid"); const pf = sum((s) => s.provider === "payfast" && s.status === "paid");
  const waiting = sum((s) => ["pending", "awaiting_verification"].includes(s.status)); const failed = sum((s) => s.status === "failed");

  const cols: Column<Pay>[] = [
    { key: "order", label: "Order", mobile: "title", render: (p) => <span><span className="block font-medium">{p.number}</span><span className="block text-xs text-ink-3">{p.customer_name}</span></span> },
    { key: "provider", label: "Method", render: (p) => METHOD[p.provider] || p.provider },
    { key: "amount", label: "Amount", align: "right", render: (p) => <span className="font-medium">{rs(p.amount)}{p.currency && p.currency !== "PKR" && <span className="text-xs text-danger"> {p.currency}</span>}</span> },
    { key: "status", label: "Status", render: (p) => <span className="flex flex-wrap items-center gap-1.5"><Badge tone={STATUS_TONE[p.status] || "neutral"}>{label(p.status)}</Badge>{p.verified && <span className="text-xs text-sage">verified</span>}</span> },
    { key: "txn", label: "Transaction", render: (p) => (p.transaction_id ? <span className="font-mono text-xs">{p.transaction_id}</span> : <span className="text-ink-4">—</span>) },
    { key: "msgs", label: "Gateway msgs", align: "right", render: (p) => (p.messages ? <span>{p.messages}{p.invalid_messages > 0 && <span className="ml-1 text-xs text-danger">({p.invalid_messages} not verified)</span>}</span> : <span className="text-ink-4">0</span>) },
    { key: "order_status", label: "Order", render: (p) => <Pill map={ORDER_STATUS} k={p.order_status} /> },
    { key: "updated", label: "Updated", render: (p) => <span className="whitespace-nowrap text-ink-3">{when(p.updated_at)}</span> },
  ];
  return (
    <>
      {data && (
        <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatCard label="Paid (all methods)" value={rs(paid.amount)} sub={`${num(paid.n)} payments`} />
          <StatCard label="Paid by PayFast" value={rs(pf.amount)} sub={`${num(pf.n)} verified online payments`} />
          <StatCard label="Waiting" value={num(waiting.n)} sub={rs(waiting.amount)} />
          <StatCard label="Failed" value={num(failed.n)} sub={rs(failed.amount)} />
        </div>
      )}
      <div className="rounded-card border border-line bg-surface">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
          <SearchInput className="w-full sm:w-72" value={get("q")} onChange={(v) => set({ q: v })} placeholder="Order no., customer, transaction" />
          <Select label="Method" className="w-[calc(50%-4px)] sm:w-44" value={get("provider")} onChange={(v) => set({ provider: v })}>
            <option value="">All methods</option>{Object.entries(METHOD).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </Select>
          <Select label="Status" className="w-[calc(50%-4px)] sm:w-44" value={get("status")} onChange={(v) => set({ status: v })}>
            <option value="">All statuses</option>{["pending", "awaiting_verification", "paid", "failed", "refunded", "cancelled"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </Select>
          <label className="flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" className="size-4 accent-cobalt" checked={get("verified") === "1"} onChange={(e) => set({ verified: e.target.checked ? "1" : null })} />Verified only</label>
        </div>
        {error && <div className="p-4"><ErrorBox error={error} retry={reload} /></div>}
        {loading && !data && <div className="p-4"><Loading /></div>}
        {data && <>
          <DataTable caption="Payments" rows={data.items} columns={cols} rowKey={(p) => p.id} href={(p) => `/admin/orders/${p.order_id}`} empty="No payments match." />
          <Pagination total={data.total} limit={data.limit} page={data.page} onPage={(p) => set({ page: p })} />
        </>}
      </div>
    </>
  );
}

function LogList() {
  const { get, set } = useQueryState();
  const page = Math.max(1, Number(get("page", "1")) || 1);
  const qs = new URLSearchParams({ page: String(page) });
  if (get("invalid") === "1") qs.set("invalid", "1");
  const { data, error, loading, reload } = useAdminData<Logs>("/payments/logs?" + qs);
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="rounded-card border border-line bg-surface">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <label className="flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" className="size-4 accent-cobalt" checked={get("invalid") === "1"} onChange={(e) => set({ invalid: e.target.checked ? "1" : null })} />Only messages that failed verification</label>
        <p className="text-xs text-ink-3 sm:ml-auto">Keys, tokens and passwords are hidden by the server.</p>
      </div>
      {error && <div className="p-4"><ErrorBox error={error} retry={reload} /></div>}
      {loading && !data && <div className="p-4"><Loading /></div>}
      {data && (data.items.length ? (
        <ul className="divide-y divide-line">
          {data.items.map((l) => (
            <li key={l.id} className="px-5 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-medium uppercase tracking-wide">{l.kind}</span>
                <span className="text-ink-3">{l.provider}</span>
                {l.valid ? <Badge tone="sage">Verified</Badge> : <Badge tone="danger">Not verified</Badge>}
                {l.number && l.order_id ? <a href={`/admin/orders/${l.order_id}`} className="hover:underline">{l.number}</a> : <span className="text-ink-4">no order</span>}
                <span className="ml-auto text-xs text-ink-3">{when(l.created_at)}</span>
                <button type="button" className="text-xs underline underline-offset-4" aria-expanded={open === l.id} onClick={() => setOpen(open === l.id ? null : l.id)}>{open === l.id ? "Hide" : "Details"}</button>
              </div>
              {open === l.id && <pre className="mt-2 max-h-72 overflow-auto rounded-media bg-sand p-3 text-xs leading-5">{JSON.stringify(l.payload, null, 2)}</pre>}
            </li>
          ))}
        </ul>
      ) : <p className="px-5 py-14 text-center text-sm text-ink-3">No gateway messages{get("invalid") === "1" ? " that failed verification" : " yet"}.</p>)}
      {data && (page > 1 || data.items.length === data.limit) && (
        <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
          <button type="button" disabled={page <= 1} onClick={() => set({ page: page - 1 })} className="h-9 rounded-field border border-line-2 px-3 text-[13px] disabled:text-ink-4">Newer</button>
          <button type="button" disabled={data.items.length < data.limit} onClick={() => set({ page: page + 1 })} className="h-9 rounded-field border border-line-2 px-3 text-[13px] disabled:text-ink-4">Older</button>
        </div>
      )}
    </div>
  );
}
