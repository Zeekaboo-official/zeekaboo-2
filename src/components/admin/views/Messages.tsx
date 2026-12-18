"use client";
// Contact form messages: new / done, search, reply by email or phone, delete.
import { useState } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { when } from "@/lib/admin/labels";
import { Badge, Button, Notice } from "@/components/ui/primitives";
import { useAdmin } from "../AdminProvider";
import { ErrorBox, Loading, NoAccess, PageHeader, Pagination, Panel, SearchInput, Select, useQueryState } from "../ui";
import { Empty } from "./_shared";

interface Msg { id: number; name: string; email: string; phone: string; subject: string; message: string; status: "new" | "done"; created_at: string }
interface List { items: Msg[]; total: number; unread: number; page: number; limit: number; ready: boolean }

export function Messages() {
  const { can, toast, confirm } = useAdmin();
  const qs = useQueryState();
  const q = qs.get("q"); const status = qs.get("status"); const page = Number(qs.get("page", "1")) || 1;
  const p = new URLSearchParams({ page: String(page) }); if (q) p.set("q", q); if (status) p.set("status", status);
  const { data, error, loading, reload } = useAdminData<List>(can("messages") ? "/messages?" + p : null);
  const [open, setOpen] = useState<number | null>(null);
  if (!can("messages")) return <NoAccess />;

  async function setStatus(m: Msg, s: "new" | "done") {
    try { await adminApi(`/messages/${m.id}`, { method: "PATCH", body: { status: s } }); toast(s === "done" ? "Marked as done" : "Marked as new"); reload(); } catch (e) { toast(errorText(e), "error"); }
  }
  async function remove(m: Msg) {
    if (!(await confirm({ title: "Delete this message?", text: `From ${m.name} (${m.email}).`, yes: "Delete", danger: true }))) return;
    try { await adminApi(`/messages/${m.id}`, { method: "DELETE" }); toast("Message deleted"); reload(); } catch (e) { toast(errorText(e), "error"); }
  }

  return (
    <>
      <PageHeader title="Messages" text={data ? `${data.unread} new message${data.unread === 1 ? "" : "s"} from the contact page.` : "From the contact page."} />
      {error && <ErrorBox error={error} retry={reload} />}
      {data && !data.ready && <Notice tone="honey">The messages table is not in the database yet (database/migrations).</Notice>}
      <Panel pad={false} title={<div className="flex flex-wrap gap-2">
        <SearchInput value={q} onChange={(v) => qs.set({ q: v })} placeholder="Search name, email, subject" className="w-72 max-w-full" />
        <Select label="Status" value={status} onChange={(v) => qs.set({ status: v })} className="w-36"><option value="">All</option><option value="new">New</option><option value="done">Done</option></Select>
      </div>}>
        {loading && !data ? <div className="p-5"><Loading /></div> : !data?.items.length ? <Empty icon="mail" title={q || status ? "No messages match" : "No messages yet"} /> : (
          <ul className="divide-y divide-line">
            {data.items.map((m) => (
              <li key={m.id} className={m.status === "new" ? "bg-honey-soft/30" : undefined}>
                <button type="button" onClick={() => setOpen(open === m.id ? null : m.id)} aria-expanded={open === m.id} className="flex w-full flex-wrap items-baseline gap-x-3 gap-y-1 px-5 py-3.5 text-left hover:bg-sand/50">
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-medium">{m.status === "new" && <span className="size-2 rounded-full bg-berry" aria-label="New" />}{m.subject}</span>
                    <span className="block truncate text-xs text-ink-3">{m.name} · {m.email}{open !== m.id && ` — ${m.message.slice(0, 90)}`}</span>
                  </span>
                  <span className="text-xs text-ink-3">{when(m.created_at)}</span>
                </button>
                {open === m.id && (
                  <div className="px-5 pb-5">
                    <p className="whitespace-pre-line rounded-field bg-sand/60 p-4 text-sm leading-6">{m.message}</p>
                    <p className="mt-3 text-sm text-ink-2">{m.name} · <a className="underline" href={`mailto:${m.email}?subject=${encodeURIComponent("Re: " + m.subject)}`}>{m.email}</a>{m.phone && <> · <a className="underline" href={`tel:${m.phone.replace(/[^\d+]/g, "")}`}>{m.phone}</a></>}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {m.status === "new" ? <Button size="sm" onClick={() => setStatus(m, "done")}>Mark as done</Button> : <Button size="sm" variant="secondary" onClick={() => setStatus(m, "new")}>Mark as new</Button>}
                      <Button size="sm" variant="danger" onClick={() => remove(m)}>Delete</Button>
                      <Badge tone={m.status === "new" ? "berry" : "neutral"} className="self-center">{m.status === "new" ? "New" : "Done"}</Badge>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {data && data.total > 0 && <Pagination total={data.total} limit={data.limit} page={page} onPage={(n) => qs.set({ page: n })} />}
      </Panel>
    </>
  );
}
