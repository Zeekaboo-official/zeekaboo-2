"use client";
// Dashboard: real numbers only (GET /api/admin/dashboard). Revenue excludes cancelled orders; "paid" counts orders
// whose payment is confirmed. Trends compare the last 30 days with the 30 days before.
import { useAdminData } from "@/lib/admin/api";
import { METHOD, ORDER_STATUS, PAY_STATUS, ago, num, rs } from "@/lib/admin/labels";
import { ButtonLink, Notice } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";
import { AreaChart, BarList } from "../charts";
import { ErrorBox, Loading, NoAccess, PageHeader, Panel, Pill, StatCard } from "../ui";

interface D {
  days30: { day: string; total: number; orders: number }[];
  last30: { total: number; orders: number; average: number; newCustomers: number }; previous30: { total: number; orders: number };
  topProducts: { id: number; name: string; units: number; revenue: number }[]; topCategories: { name: string; revenue: number }[];
  byMethod: { method: string; orders: number; total: number }[];
  today: { n: number; t: number }; week: { n: number; t: number };
  byStatus: Record<string, number>;
  totals: { sales: number; paid: number; orders: number; customers: number; products: number; activeProducts: number; pending: number; completed: number };
  recent: { id: number; number: string; customer_name: string; city: string; total: number; status: string; payment_method: string; payment_status: string; created_at: string }[];
  lowStock: { id: number; name: string; stock: number }[]; lowStockAlert: number; awaitingPayment: number;
}
const trend = (a: number, b: number) => (b > 0 ? ((a - b) / b) * 100 : null);

export function Dashboard() {
  const { can, me } = useAdmin();
  const { data: d, error, loading, reload } = useAdminData<D>(can("dashboard") ? "/dashboard" : null);
  if (!can("dashboard")) return <NoAccess />;
  const hello = `Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, ${(me.name || "").split(" ")[0] || "there"}`;
  return (
    <>
      <PageHeader title={hello} text="Here is how the shop is doing." actions={can("products") && <ButtonLink href="/admin/products/new"><Icon name="plus" size={16} />Add product</ButtonLink>} />
      {error && <ErrorBox error={error} retry={reload} />}
      {loading && !d && <Loading rows={8} />}
      {d && (
        <div className="space-y-6">
          {(d.totals.pending > 0 || d.awaitingPayment > 0) && (
            <div className="grid gap-3 md:grid-cols-2">
              {d.totals.pending > 0 && <a href="/admin/orders?status=pending" className="block"><Notice tone="honey" icon="receipt"><b>{d.totals.pending} new order{d.totals.pending === 1 ? "" : "s"}</b> waiting to be confirmed →</Notice></a>}
              {d.awaitingPayment > 0 && <a href="/admin/orders?payment_status=awaiting_verification" className="block"><Notice tone="honey" icon="bank"><b>{d.awaitingPayment} bank transfer{d.awaitingPayment === 1 ? "" : "s"}</b> to check →</Notice></a>}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard label="Revenue · 30 days" value={rs(d.last30.total)} trend={trend(d.last30.total, d.previous30.total)} sub="vs previous 30 days" />
            <StatCard label="Orders · 30 days" value={num(d.last30.orders)} trend={trend(d.last30.orders, d.previous30.orders)} sub={`${d.today.n} today`} href="/admin/orders" />
            <StatCard label="Average order" value={rs(d.last30.average)} sub="last 30 days" />
            <StatCard label="New customers" value={num(d.last30.newCustomers)} sub={`${num(d.totals.customers)} accounts in total`} href={can("customers") ? "/admin/customers" : undefined} />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Panel title="Revenue, last 30 days" className="xl:col-span-2" actions={<span className="text-xs text-ink-3">excl. cancelled</span>}>
              {d.last30.orders ? <AreaChart label="Revenue per day, last 30 days" data={d.days30.map((x) => ({ x: x.day, y: x.total }))} format={rs} />
                : <p className="py-16 text-center text-sm text-ink-3">No orders in the last 30 days yet.</p>}
            </Panel>
            <Panel title="Orders by status">
              <ul className="space-y-2.5">
                {Object.keys(ORDER_STATUS).map((s) => (
                  <li key={s}><a href={`/admin/orders?status=${s}`} className="flex items-center justify-between rounded-field px-2 py-1.5 hover:bg-sand"><Pill map={ORDER_STATUS} k={s} /><span className="tabular-nums text-sm">{num(d.byStatus[s] || 0)}</span></a></li>
                ))}
              </ul>
              <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
                <div><dt className="text-ink-3">All-time sales</dt><dd className="font-medium tabular-nums">{rs(d.totals.sales)}</dd></div>
                <div><dt className="text-ink-3">Confirmed paid</dt><dd className="font-medium tabular-nums">{rs(d.totals.paid)}</dd></div>
              </dl>
            </Panel>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Panel title="Latest orders" className="xl:col-span-2" pad={false} actions={<a href="/admin/orders" className="text-sm text-ink-2 hover:underline">All orders</a>}>
              {d.recent.length ? (
                <ul className="divide-y divide-line">
                  {d.recent.map((o) => (
                    <li key={o.id}><a href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-sand/50">
                      <span className="min-w-0 flex-1"><span className="block font-medium">{o.number}</span><span className="block truncate text-xs text-ink-3">{o.customer_name} · {o.city} · {ago(o.created_at)}</span></span>
                      <span className="flex items-center gap-2"><Pill map={ORDER_STATUS} k={o.status} /><Pill map={PAY_STATUS} k={o.payment_status} /></span>
                      <span className="w-24 text-right font-medium tabular-nums">{rs(o.total)}</span>
                    </a></li>
                  ))}
                </ul>
              ) : <p className="px-5 py-12 text-center text-sm text-ink-3">No orders yet. They will show up here.</p>}
            </Panel>
            <Panel title="Low stock" pad={false} actions={can("inventory") && <a href="/admin/inventory?stock=low" className="text-sm text-ink-2 hover:underline">Inventory</a>}>
              {d.lowStock.length ? (
                <ul className="divide-y divide-line">
                  {d.lowStock.map((p) => (
                    <li key={p.id}><a href={`/admin/products/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm hover:bg-sand/50">
                      <span className="truncate">{p.name}</span><span className={p.stock ? "shrink-0 font-medium text-[#8a6416]" : "shrink-0 font-medium text-danger"}>{p.stock ? `${p.stock} left` : "Sold out"}</span>
                    </a></li>
                  ))}
                </ul>
              ) : <p className="px-5 py-12 text-center text-sm text-ink-3">Every product has more than {d.lowStockAlert} in stock.</p>}
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Top products · 30 days"><BarList format={rs} items={d.topProducts.map((p) => ({ label: p.name, value: p.revenue, sub: `${p.units} sold`, href: `/admin/products/${p.id}` }))} /></Panel>
            <Panel title="Top categories · 30 days"><BarList format={rs} items={d.topCategories.map((c) => ({ label: c.name, value: c.revenue }))} /></Panel>
            <Panel title="Payment methods · 30 days"><BarList format={(n) => `${n} order${n === 1 ? "" : "s"}`} items={d.byMethod.map((m) => ({ label: METHOD[m.method] || m.method, value: m.orders, sub: rs(m.total) }))} /></Panel>
          </div>
        </div>
      )}
    </>
  );
}
