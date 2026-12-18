"use client";
// One customer: details, saved addresses, all their orders, and block / unblock (a blocked customer cannot log in;
// their orders stay).
import { useState } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { METHOD, ORDER_STATUS, PAY_STATUS, day, rs, when } from "@/lib/admin/labels";
import { Badge, Button } from "@/components/ui/primitives";
import { useAdmin } from "../AdminProvider";
import { DataTable, ErrorBox, Loading, NoAccess, PageHeader, Panel, Pill, StatCard, type Column } from "../ui";

interface Detail {
  customer: { id: number; name: string; email: string; phone: string | null; status: string; created_at: string; last_login_at: string | null };
  addresses: { id: number; label: string; name: string; phone: string; city: string; address: string; is_default: boolean }[];
  orders: { id: number; number: string; total: number; status: string; payment_method: string; payment_status: string; created_at: string; items: number | null }[];
  spent: number;
}
type O = Detail["orders"][number];

export function CustomerDetail({ id }: { id: string }) {
  const { can, toast, confirm } = useAdmin();
  const { data: d, error, loading, reload } = useAdminData<Detail>(can("customers") ? "/customers/" + encodeURIComponent(id) : null);
  const [busy, setBusy] = useState(false);
  if (!can("customers")) return <NoAccess />;
  if (error && !d) return <><PageHeader title="Customer" back={["/admin/customers", "Customers"]} /><ErrorBox error={error} retry={reload} /></>;
  if (loading || !d) return <Loading rows={6} />;
  const c = d.customer; const blocked = c.status === "blocked";

  async function toggle() {
    if (!blocked && !(await confirm({ title: `Block ${c.name}?`, text: "They are logged out and cannot log in or check out with this account. Their orders stay. You can unblock them at any time.", yes: "Block account", danger: true }))) return;
    setBusy(true);
    try { await adminApi(`/customers/${c.id}`, { method: "PATCH", body: { status: blocked ? "active" : "blocked" } }); toast(blocked ? "Account unblocked" : "Account blocked"); reload(); }
    catch (x) { toast(errorText(x), "error"); }
    setBusy(false);
  }
  const counted = d.orders.filter((o) => o.status !== "cancelled");
  const cols: Column<O>[] = [
    { key: "n", label: "Order", mobile: "title", render: (o) => <span className="font-medium">{o.number}</span> },
    { key: "d", label: "Date", render: (o) => <span className="whitespace-nowrap text-ink-2">{when(o.created_at)}</span> },
    { key: "i", label: "Items", align: "right", render: (o) => o.items || 0 },
    { key: "t", label: "Total", align: "right", render: (o) => rs(o.total) },
    { key: "p", label: "Payment", render: (o) => <span className="flex flex-wrap items-center gap-1.5"><Pill map={PAY_STATUS} k={o.payment_status} /><span className="text-xs text-ink-3">{METHOD[o.payment_method] || o.payment_method}</span></span> },
    { key: "s", label: "Status", render: (o) => <Pill map={ORDER_STATUS} k={o.status} /> },
  ];
  return (
    <>
      <PageHeader back={["/admin/customers", "Customers"]} title={c.name}
        text={<span className="inline-flex flex-wrap items-center gap-2">{blocked ? <Badge tone="danger">Blocked</Badge> : <Badge tone="sage">Active</Badge>}<span>Customer since {day(c.created_at)}</span></span>}
        actions={<Button variant={blocked ? "secondary" : "danger"} busy={busy} onClick={toggle}>{blocked ? "Unblock account" : "Block account"}</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Orders" value={d.orders.length} sub={`${counted.length} not cancelled`} />
        <StatCard label="Total spent" value={rs(d.spent)} sub="excl. cancelled" />
        <StatCard label="Average order" value={rs(counted.length ? d.spent / counted.length : 0)} />
        <StatCard label="Last login" value={<span className="text-xl">{day(c.last_login_at)}</span>} />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6">
          <Panel title="Contact">
            <dl className="space-y-2 text-sm">
              <div><dt className="text-ink-3">Email</dt><dd><a className="hover:underline" href={`mailto:${c.email}`}>{c.email}</a></dd></div>
              <div><dt className="text-ink-3">Mobile</dt><dd>{c.phone ? <a className="hover:underline" href={`tel:${c.phone}`}>{c.phone}</a> : "—"}</dd></div>
            </dl>
          </Panel>
          <Panel title={`Saved addresses (${d.addresses.length})`}>
            {d.addresses.length ? (
              <ul className="space-y-3 text-sm">
                {d.addresses.map((a) => (
                  <li key={a.id} className="rounded-field border border-line p-3">
                    <p className="flex items-center gap-2 font-medium">{a.label}{a.is_default && <Badge tone="sage">Default</Badge>}</p>
                    <p className="mt-1 leading-6 text-ink-2">{a.name} · {a.phone}<br />{a.address}, {a.city}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-ink-3">No saved addresses.</p>}
          </Panel>
        </div>
        <Panel title="Orders" className="xl:col-span-2" pad={false}>
          <DataTable caption="Orders by this customer" rows={d.orders} columns={cols} rowKey={(o) => o.id} href={(o) => `/admin/orders/${o.id}`} empty="This customer has not ordered yet." />
        </Panel>
      </div>
    </>
  );
}
