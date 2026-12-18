"use client";
// Newsletter subscribers (footer sign-up): search, export all as CSV, remove.
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { when } from "@/lib/admin/labels";
import { ButtonLink, Notice } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";
import { DataTable, ErrorBox, Loading, NoAccess, PageHeader, Pagination, Panel, SearchInput, useQueryState, type Column } from "../ui";
import { Empty, IconBtn } from "./_shared";

interface Sub { id: number; email: string; source: string; created_at: string }
interface List { items: Sub[]; total: number; page: number; limit: number; ready: boolean }

export function Subscribers() {
  const { can, toast, confirm } = useAdmin();
  const qs = useQueryState();
  const q = qs.get("q"); const page = Number(qs.get("page", "1")) || 1;
  const p = new URLSearchParams({ page: String(page) }); if (q) p.set("q", q);
  const { data, error, loading, reload } = useAdminData<List>(can("subscribers") ? "/subscribers?" + p : null);
  if (!can("subscribers")) return <NoAccess />;
  async function remove(s: Sub) {
    if (!(await confirm({ title: `Remove ${s.email}?`, text: "They will no longer be on your newsletter list.", yes: "Remove", danger: true }))) return;
    try { await adminApi(`/subscribers/${s.id}`, { method: "DELETE" }); toast("Subscriber removed"); reload(); } catch (e) { toast(errorText(e), "error"); }
  }
  const cols: Column<Sub>[] = [
    { key: "email", label: "Email", mobile: "title", render: (s) => <a className="hover:underline" href={`mailto:${s.email}`}>{s.email}</a> },
    { key: "source", label: "Signed up from", render: (s) => s.source || "—" },
    { key: "when", label: "Date", render: (s) => when(s.created_at) },
    { key: "x", label: <span className="sr-only">Remove</span>, align: "right", render: (s) => <span className="inline-flex"><IconBtn icon="trash" label={`Remove ${s.email}`} danger onClick={() => remove(s)} /></span> },
  ];
  return (
    <>
      <PageHeader title="Newsletter subscribers" text="Only email people who signed up, and include a way to unsubscribe."
        actions={data?.total ? <ButtonLink variant="secondary" href="/api/admin/subscribers.csv"><Icon name="download" size={16} />Export CSV</ButtonLink> : null} />
      {error && <ErrorBox error={error} retry={reload} />}
      {data && !data.ready && <Notice tone="honey">The newsletter table is not in the database yet (database/migrations).</Notice>}
      <Panel pad={false} title={<SearchInput value={q} onChange={(v) => qs.set({ q: v })} placeholder="Search email" className="w-72 max-w-full" />}>
        {loading && !data ? <div className="p-5"><Loading /></div> : !data?.items.length ? <Empty icon="megaphone" title={q ? "No subscriber matches" : "No subscribers yet"} /> : <DataTable rows={data.items} columns={cols} rowKey={(s) => s.id} caption="Subscribers" />}
        {data && data.total > 0 && <Pagination total={data.total} limit={data.limit} page={page} onPage={(n) => qs.set({ page: n })} />}
      </Panel>
    </>
  );
}
