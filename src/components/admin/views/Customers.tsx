"use client";
// Registered customers: search, active/blocked filter, orders and money spent (cancelled orders excluded).
import { useAdminData } from "@/lib/admin/api";
import { day, num, rs } from "@/lib/admin/labels";
import { Badge } from "@/components/ui/primitives";
import { useAdmin } from "../AdminProvider";
import { DataTable, ErrorBox, Loading, NoAccess, PageHeader, Pagination, SearchInput, Select, useQueryState, type Column } from "../ui";

interface Row { id: number; name: string; email: string; phone: string | null; status: string; created_at: string; last_login_at: string | null; orders: number | string; spent: number | string }
interface List { items: Row[]; total: number | string; page: number; limit: number }

export function Customers() {
  const { can } = useAdmin();
  const { get, set } = useQueryState();
  const page = Math.max(1, Number(get("page", "1")) || 1);
  const qs = new URLSearchParams();
  for (const k of ["q", "status"]) if (get(k)) qs.set(k, get(k));
  if (page > 1) qs.set("page", String(page));
  const { data, error, loading, reload } = useAdminData<List>(can("customers") ? "/customers" + (qs.toString() ? "?" + qs : "") : null);
  if (!can("customers")) return <NoAccess />;
  const cols: Column<Row>[] = [
    { key: "name", label: "Customer", mobile: "title", render: (c) => <span><span className="block font-medium">{c.name}</span><span className="block text-xs text-ink-3">{c.email}</span></span> },
    { key: "phone", label: "Mobile", render: (c) => c.phone || <span className="text-ink-4">—</span> },
    { key: "orders", label: "Orders", align: "right", render: (c) => num(c.orders) },
    { key: "spent", label: "Spent", align: "right", render: (c) => rs(c.spent) },
    { key: "joined", label: "Joined", render: (c) => <span className="text-ink-2">{day(c.created_at)}</span> },
    { key: "last", label: "Last login", render: (c) => <span className="text-ink-3">{day(c.last_login_at)}</span> },
    { key: "status", label: "Status", render: (c) => (c.status === "blocked" ? <Badge tone="danger">Blocked</Badge> : <Badge tone="sage">Active</Badge>) },
  ];
  return (
    <>
      <PageHeader title="Customers" text={data ? `${num(data.total)} registered account${Number(data.total) === 1 ? "" : "s"}. Guests who checked out without an account are only in Orders.` : undefined} />
      <div className="rounded-card border border-line bg-surface">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
          <SearchInput className="w-full sm:w-80" value={get("q")} onChange={(v) => set({ q: v })} placeholder="Name, email or mobile" />
          <Select label="Status" className="w-40" value={get("status")} onChange={(v) => set({ status: v })}>
            <option value="">All accounts</option><option value="active">Active</option><option value="blocked">Blocked</option>
          </Select>
        </div>
        {error && <div className="p-4"><ErrorBox error={error} retry={reload} /></div>}
        {loading && !data && <div className="p-4"><Loading /></div>}
        {data && <>
          <DataTable caption="Customers" rows={data.items} columns={cols} rowKey={(c) => c.id} href={(c) => `/admin/customers/${c.id}`} empty="No customers found." />
          <Pagination total={Number(data.total)} limit={data.limit} page={data.page} onPage={(p) => set({ page: p })} />
        </>}
      </div>
    </>
  );
}
