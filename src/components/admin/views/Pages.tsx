"use client";
// Information pages (about, shipping, returns, privacy, terms, contact – linked from the footer) and extra pages
// (/page/<link-name>). Text format: an empty line between paragraphs, "## " starts a heading, lines starting "- "
// make a list. The six standard pages cannot be deleted (the footer links to them).
import { useState, type FormEvent } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { ADDR, url } from "@/lib/addresses";
import { ago } from "@/lib/admin/labels";
import { Badge, Button, Notice, TextArea, TextField } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";
import { ErrorBox, Loading, NoAccess, PageHeader, Panel, useQueryState } from "../ui";
import { Empty } from "./_shared";

interface Page { slug: string; title: string; body: string; updated_at: string }
const STANDARD = Object.keys(ADDR.INFO);

export function Pages() {
  const { can, toast, confirm } = useAdmin();
  const qs = useQueryState();
  const open = qs.get("edit");
  const { data, error, loading, reload } = useAdminData<{ items: Page[] }>(can("pages") ? "/pages" : null);
  if (!can("pages")) return <NoAccess />;
  const items = data?.items || [];
  const pg = open === "new" ? { slug: "", title: "", body: "", updated_at: "" } : items.find((p) => p.slug === open) || null;

  async function remove(p: Page) {
    if (!(await confirm({ title: `Delete “${p.title}”?`, text: "Links to this page will show “page not found”.", yes: "Delete page", danger: true }))) return;
    try { await adminApi(`/pages/${encodeURIComponent(p.slug)}`, { method: "DELETE" }); toast("Page deleted"); qs.set({ edit: null }); reload(); } catch (e) { toast(errorText(e), "error"); }
  }

  return (
    <>
      <PageHeader title="Pages" text="Information pages linked from the footer, and any extra pages you add." actions={<Button onClick={() => qs.set({ edit: "new" })}><Icon name="plus" size={16} />Add page</Button>} />
      {error && <ErrorBox error={error} retry={reload} />}
      {loading && !data ? <Loading /> : (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <Panel pad={false}>
            {!items.length ? <Empty icon="file" title="No pages yet" /> : (
              <ul className="divide-y divide-line">
                {items.map((p) => (
                  <li key={p.slug}>
                    <button type="button" onClick={() => qs.set({ edit: p.slug })} aria-current={open === p.slug ? "page" : undefined}
                      className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-sand/50 aria-[current=page]:bg-sand">
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{p.title}</span><span className="block truncate text-xs text-ink-3">{url.page(p.slug)} · {ago(p.updated_at)}</span></span>
                      {STANDARD.includes(p.slug) && <Badge>Footer</Badge>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {pg ? <Editor key={open || ""} pg={pg} isNew={open === "new"} onSaved={(slug) => { reload(); qs.set({ edit: slug }); }} onDelete={!STANDARD.includes(pg.slug) && open !== "new" ? () => remove(pg) : undefined} />
            : <Panel><p className="py-10 text-center text-sm text-ink-3">Choose a page to edit, or add a new one.</p></Panel>}
        </div>
      )}
    </>
  );
}

function Editor({ pg, isNew, onSaved, onDelete }: { pg: Page; isNew: boolean; onSaved(slug: string): void; onDelete?(): void }) {
  const { toast } = useAdmin();
  const [title, setTitle] = useState(pg.title); const [slug, setSlug] = useState(pg.slug); const [body, setBody] = useState(pg.body);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault(); setErr("");
    const s = isNew ? slug.trim() || title.trim() : pg.slug;
    if (!s) return setErr("Enter a title.");
    setBusy(true);
    try { const r = await adminApi<{ slug: string }>(`/pages/${encodeURIComponent(s)}`, { method: "PUT", body: { title, body } }); toast("Page saved"); onSaved(r.slug); }
    catch (x) { setErr(errorText(x)); }
    setBusy(false);
  }
  return (
    <Panel title={isNew ? "New page" : pg.title} actions={!isNew && <a href={url.page(pg.slug)} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-sm text-ink-2 hover:underline">View<Icon name="external" size={14} /></a>}>
      <form onSubmit={save} className="space-y-4">
        <TextField id="pt" label="Title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        {isNew && <TextField id="ps" label="Link name" maxLength={60} placeholder="e.g. gift-wrapping" hint={`The page will be at /page/${slug || "your-link-name"}`} value={slug} onChange={(e) => setSlug(e.target.value)} />}
        <TextArea id="pb" label="Text" rows={18} maxLength={20000} className="font-mono text-[13px]" value={body} onChange={(e) => setBody(e.target.value)}
          hint={<>Leave an empty line between paragraphs. Start a line with <code>## </code> for a heading, or <code>- </code> for a list item.</>} />
        {err && <Notice tone="danger" icon="alert">{err}</Notice>}
        <div className="flex gap-3">
          <Button type="submit" busy={busy}>Save page</Button>
          {onDelete && <Button variant="danger" onClick={onDelete}>Delete</Button>}
        </div>
      </form>
    </Panel>
  );
}
