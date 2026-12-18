"use client";
// Audit log: every change made in the admin portal (who, what, when, from which IP) and admin log-ins / failed
// log-ins. Only field names are recorded, never values, so passwords and customer details stay out of it.
import { useAdminData } from "@/lib/admin/api";
import { when } from "@/lib/admin/labels";
import { Badge, Notice, type Tone } from "@/components/ui/primitives";
import { useAdmin } from "../AdminProvider";
import { DataTable, ErrorBox, Loading, NoAccess, PageHeader, Pagination, Panel, Select, useQueryState, type Column } from "../ui";
import { Empty } from "./_shared";

interface Row { id: number; admin_id: number | null; admin_email: string; action: string; entity: string; entity_id: string; summary: string; ip: string; created_at: string }
interface List { items: Row[]; total: number; page: number; limit: number; ready: boolean }
const ACTION: Record<string, [string, Tone]> = { create: ["Created", "sage"], update: ["Changed", "sky"], delete: ["Deleted", "danger"], login: ["Logged in", "neutral"], login_fail: ["Failed log-in", "honey"] };
const ENTITIES = ["products", "orders", "categories", "brands", "inventory", "customers", "coupons", "reviews", "messages", "subscribers", "pages", "banners", "settings", "uploads", "users", "profile", "password", "session"];

export function Audit() {
  const { can } = useAdmin();
  const qs = useQueryState();
  const page = Number(qs.get("page", "1")) || 1; const entity = qs.get("entity"); const action = qs.get("action"); const admin = qs.get("admin");
  const p = new URLSearchParams({ page: String(page) }); if (entity) p.set("entity", entity); if (action) p.set("action", action); if (admin) p.set("admin", admin);
  const { data, error, loading, reload } = useAdminData<List>(can("audit") ? "/audit?" + p : null);
  const users = useAdminData<{ items: { id: number; name: string; email: string }[] }>(can("audit") && can("users") ? "/users" : null);
  if (!can("audit")) return <NoAccess />;
  const cols: Column<Row>[] = [
    { key: "when", label: "When", render: (r) => <span className="whitespace-nowrap">{when(r.created_at)}</span> },
    { key: "who", label: "Who", mobile: "title", render: (r) => r.admin_email || <span className="text-ink-3">Unknown</span> },
    { key: "what", label: "Action", render: (r) => <Badge tone={(ACTION[r.action] || [r.action, "neutral"])[1]}>{(ACTION[r.action] || [r.action])[0]}</Badge> },
    { key: "on", label: "On", render: (r) => <span>{r.entity}{r.entity_id && <span className="text-ink-3"> #{r.entity_id}</span>}</span> },
    { key: "sum", label: "Details", render: (r) => <span className="text-ink-2">{r.summary || "—"}</span> },
    { key: "ip", label: "IP", render: (r) => <span className="font-mono text-xs text-ink-3">{r.ip || "—"}</span> },
  ];
  return (
    <>
      <PageHeader title="Audit log" text="Changes made in the admin portal, and admin log-ins." />
      {error && <ErrorBox error={error} retry={reload} />}
      {data && !data.ready && <Notice tone="honey">The audit log needs the database update database/migrations/010_v7_commerce.sql.</Notice>}
      <Panel pad={false} title={<div className="flex flex-wrap gap-2">
        <Select label="Section" value={entity} onChange={(v) => qs.set({ entity: v })} className="w-40"><option value="">All sections</option>{ENTITIES.map((e) => <option key={e} value={e}>{e}</option>)}</Select>
        <Select label="Action" value={action} onChange={(v) => qs.set({ action: v })} className="w-40"><option value="">All actions</option>{Object.entries(ACTION).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</Select>
        {users.data && <Select label="Admin" value={admin} onChange={(v) => qs.set({ admin: v })} className="w-48"><option value="">All admins</option>{users.data.items.map((u) => <option key={u.id} value={u.id}>{u.name || u.email}</option>)}</Select>}
      </div>}>
        {loading && !data ? <div className="p-5"><Loading /></div> : !data?.items.length ? <Empty icon="history" title="Nothing recorded" text={entity || action || admin ? "No entries match these filters." : undefined} /> : <DataTable rows={data.items} columns={cols} rowKey={(r) => r.id} caption="Audit log" />}
        {data && data.total > 0 && <Pagination total={data.total} limit={data.limit} page={page} onPage={(n) => qs.set({ page: n })} />}
      </Panel>
    </>
  );
}
