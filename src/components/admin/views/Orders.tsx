"use client";
// Orders: search, filters (status, payment, dates) kept in the address bar, CSV export with the same filters.
import { useAdminData } from "@/lib/admin/api";
import { METHOD, ORDER_STATUS, PAY_STATUS, rs, when } from "@/lib/admin/labels";
import { ButtonLink, fieldClass, cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";
import { DataTable, ErrorBox, Loading, NoAccess, PageHeader, Pagination, Pill, SearchInput, Select, useQueryState, type Column } from "../ui";

interface Row { id: number; number: string; customer_name: string; phone: string; city: string; total: number; status: string; payment_method: string; payment_status: string; created_at: string; items: number | null; customer_id: number | null }
interface List { items: Row[]; total: number; page: number; limit: number }
const KEYS = ["q", "status", "payment_status", "from", "to"] as const;

export function Orders() {
  const { can } = useAdmin();
  const { get, set } = useQueryState();
  const page = Math.max(1, Number(get("page", "1")) || 1);
  const qs = new URLSearchParams();
  KEYS.forEach((k) => { if (get(k)) qs.set(k, get(k)); });
  const csv = "/api/admin/orders.csv" + (qs.toString() ? "?" + qs : "");
  if (page > 1) qs.set("page", String(page));
  const { data, error, loading, reload } = useAdminData<List>(can("orders") ? "/orders" + (qs.toString() ? "?" + qs : "") : null);
  if (!can("orders")) return <NoAccess />;
  const filtered = KEYS.some((k) => get(k));

  const cols: Column<Row>[] = [
    { key: "number", label: "Order", mobile: "title", render: (o) => <span className="font-medium">{o.number}</span> },
    { key: "customer", label: "Customer", render: (o) => <span><span className="block">{o.customer_name}</span><span className="block text-xs text-ink-3">{o.phone} · {o.city}</span></span> },
    { key: "date", label: "Date", render: (o) => <span className="whitespace-nowrap text-ink-2">{when(o.created_at)}</span> },
    { key: "items", label: "Items", align: "right", render: (o) => o.items || 0 },
    { key: "total", label: "Total", align: "right", render: (o) => <span className="font-medium">{rs(o.total)}</span> },
    { key: "payment", label: "Payment", render: (o) => <span className="flex flex-wrap items-center gap-1.5"><Pill map={PAY_STATUS} k={o.payment_status} /><span className="text-xs text-ink-3">{METHOD[o.payment_method] || o.payment_method}</span></span> },
    { key: "status", label: "Status", render: (o) => <Pill map={ORDER_STATUS} k={o.status} /> },
  ];

  return (
    <>
      <PageHeader title="Orders" text={data ? `${data.total.toLocaleString("en-US")} order${data.total === 1 ? "" : "s"}${filtered ? " match these filters" : ""}` : undefined}
        actions={<ButtonLink variant="secondary" href={csv}><Icon name="download" size={16} />Export CSV</ButtonLink>} />
      <div className="rounded-card border border-line bg-surface">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
          <SearchInput className="w-full sm:w-72" value={get("q")} onChange={(v) => set({ q: v })} placeholder="Order no., name, phone, city, email" />
          <Select label="Order status" className="w-[calc(50%-4px)] sm:w-40" value={get("status")} onChange={(v) => set({ status: v })}>
            <option value="">All statuses</option>{Object.entries(ORDER_STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
          </Select>
          <Select label="Payment status" className="w-[calc(50%-4px)] sm:w-44" value={get("payment_status")} onChange={(v) => set({ payment_status: v })}>
            <option value="">All payments</option>{Object.entries(PAY_STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
          </Select>
          <label className="flex items-center gap-1.5 text-sm text-ink-3">From<input type="date" aria-label="From date" value={get("from")} onChange={(e) => set({ from: e.target.value })} className={cn(fieldClass, "h-10 w-auto text-sm")} /></label>
          <label className="flex items-center gap-1.5 text-sm text-ink-3">To<input type="date" aria-label="To date" value={get("to")} onChange={(e) => set({ to: e.target.value })} className={cn(fieldClass, "h-10 w-auto text-sm")} /></label>
          {filtered && <button type="button" onClick={() => set({ q: null, status: null, payment_status: null, from: null, to: null })} className="ml-auto text-sm text-ink-2 underline underline-offset-4">Clear filters</button>}
        </div>
        {error && <div className="p-4"><ErrorBox error={error} retry={reload} /></div>}
        {loading && !data && <div className="p-4"><Loading /></div>}
        {data && (
          <>
            <DataTable caption="Orders" rows={data.items} columns={cols} rowKey={(o) => o.id} href={(o) => `/admin/orders/${o.id}`} empty={filtered ? "No orders match these filters." : "No orders yet."} />
            <Pagination total={Number(data.total)} limit={data.limit} page={data.page} onPage={(p) => set({ page: p })} />
          </>
        )}
      </div>
    </>
  );
}
