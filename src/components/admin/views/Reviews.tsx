"use client";
// Reviews: customers' reviews from product pages and the feedback form (never published automatically), and reviews
// the owner adds from real messages. Publish / hide, edit, add and delete. Filter: waiting / published / all.
import { useState, type FormEvent } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { day } from "@/lib/admin/labels";
import { Badge, Button, Checkbox, Notice, SelectField, Stars, TextArea, TextField } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";
import { ErrorBox, Loading, Modal, NoAccess, PageHeader, Panel, Select, useQueryState } from "../ui";
import { Empty, Grid } from "./_shared";

interface Review {
  id: number; name: string; place: string; text: string; rating: number | null; source: string; published: boolean; position: number;
  title?: string; review_day?: string | null; order_number?: string; product_sku?: string | null; product_slug?: string | null; product_name?: string | null; verified?: boolean; created_at?: string;
}
type Form = { name: string; place: string; text: string; rating: string; source: string; published: boolean; position: number; title: string; review_date: string; product: string; order_number: string };
const toForm = (r: Review | null): Form => ({
  name: r?.name || "", place: r?.place || "", text: r?.text || "", rating: r?.rating ? String(r.rating) : "", source: r?.source || "", published: r ? r.published : true, position: r?.position || 0,
  title: r?.title || "", review_date: r?.review_day || "", product: r?.product_sku || r?.product_slug || "", order_number: r?.order_number || "",
});

export function Reviews() {
  const { can, toast, confirm } = useAdmin();
  const qs = useQueryState();
  const show = qs.get("show", "waiting");
  const { data, error, loading, reload } = useAdminData<{ items: Review[]; ready: boolean; details?: boolean }>(can("reviews") ? "/reviews" : null);
  const [edit, setEdit] = useState<Review | "new" | null>(null);
  if (!can("reviews")) return <NoAccess />;
  const all = data?.items || [];
  const rows = all.filter((r) => (show === "waiting" ? !r.published : show === "published" ? r.published : true));
  const waiting = all.filter((r) => !r.published).length;

  async function setPublished(r: Review, published: boolean) {
    try { await adminApi(`/reviews/${r.id}`, { method: "PUT", body: { ...toForm(r), published } }); toast(published ? "Review published" : "Review hidden"); reload(); }
    catch (e) { toast(errorText(e), "error"); }
  }
  async function remove(r: Review) {
    if (!(await confirm({ title: "Delete this review?", text: `From ${r.name}. This cannot be undone.`, yes: "Delete", danger: true }))) return;
    try { await adminApi(`/reviews/${r.id}`, { method: "DELETE" }); toast("Review deleted"); setEdit(null); reload(); } catch (e) { toast(errorText(e), "error"); }
  }

  return (
    <>
      <PageHeader title="Reviews" text="Nothing is published until you publish it." actions={data?.ready !== false && <Button onClick={() => setEdit("new")}><Icon name="plus" size={16} />Add review</Button>} />
      {error && <ErrorBox error={error} retry={reload} />}
      {data && !data.ready && <Notice tone="honey">The reviews table is not in the database yet. Run database/migrations/005_reviews.sql once.</Notice>}
      {data?.ready && data.details === false && <Notice tone="honey" className="mb-4">To add a title, product, date and “Verified purchase”, run database/migrations/007_review_details.sql once.</Notice>}
      {loading && !data ? <Loading /> : data?.ready && (
        <Panel pad={false} title={`${rows.length} review${rows.length === 1 ? "" : "s"}`} actions={
          <Select label="Show" value={show} onChange={(v) => qs.set({ show: v === "waiting" ? null : v })} className="w-48">
            <option value="waiting">Waiting ({waiting})</option><option value="published">Published</option><option value="all">All</option>
          </Select>}>
          {!rows.length ? <Empty icon="message" title={show === "waiting" ? "No reviews waiting" : "No reviews"} text="Reviews customers send from product pages appear here for you to check." /> : (
            <ul className="divide-y divide-line">
              {rows.map((r) => (
                <li key={r.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        {r.rating ? <Stars value={r.rating} /> : <span className="text-xs text-ink-3">No stars</span>}
                        {r.published ? <Badge tone="sage">Published</Badge> : <Badge tone="honey">Waiting</Badge>}
                        {r.verified && <Badge tone="sky">Verified purchase</Badge>}
                      </p>
                      {r.title && <p className="mt-1.5 font-medium">{r.title}</p>}
                      <p className="mt-1 whitespace-pre-line text-sm leading-6 text-ink-2">{r.text}</p>
                      <p className="mt-2 text-xs text-ink-3">
                        {r.name}{r.place && `, ${r.place}`}{r.review_day && ` · ${day(r.review_day)}`}{r.source && ` · ${r.source}`}
                        {r.product_name && <> · on <a className="underline" href={`/admin/products?q=${encodeURIComponent(r.product_sku || r.product_name)}`}>{r.product_name}</a></>}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button size="sm" variant={r.published ? "secondary" : "primary"} onClick={() => setPublished(r, !r.published)}>{r.published ? "Hide" : "Publish"}</Button>
                      <Button size="sm" variant="ghost" onClick={() => setEdit(r)}>Edit</Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
      {edit && <ReviewForm key={edit === "new" ? "new" : edit.id} r={edit === "new" ? null : edit} details={data?.details !== false} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} onDelete={edit !== "new" ? () => remove(edit) : undefined} />}
    </>
  );
}

function ReviewForm({ r, details, onClose, onSaved, onDelete }: { r: Review | null; details: boolean; onClose(): void; onSaved(): void; onDelete?(): void }) {
  const { toast } = useAdmin();
  const [v, setV] = useState<Form>(toForm(r));
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = <K extends keyof Form>(k: K, x: Form[K]) => setV((o) => ({ ...o, [k]: x }));
  async function save(e?: FormEvent) {
    e?.preventDefault(); setBusy(true); setErr("");
    try { await adminApi(r ? `/reviews/${r.id}` : "/reviews", { method: r ? "PUT" : "POST", body: v }); toast(r ? "Review saved" : "Review added"); onSaved(); }
    catch (x) { setErr(errorText(x)); setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={r ? "Edit review" : "Add a review"} wide
      footer={<>{onDelete && <Button variant="danger" className="mr-auto" onClick={onDelete}>Delete</Button>}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button busy={busy} onClick={() => save()}>Save</Button></>}>
      <form onSubmit={save} className="space-y-4">
        {!r && <Notice tone="honey" icon="info">Only add reviews customers really sent you, with their permission to show their name.</Notice>}
        <Grid cols={3}>
          <TextField id="rvn" label="Customer name" required maxLength={80} value={v.name} onChange={(e) => set("name", e.target.value)} />
          <TextField id="rvp" label="City" optional maxLength={80} value={v.place} onChange={(e) => set("place", e.target.value)} />
          <SelectField id="rvr" label="Stars" value={v.rating} onChange={(e) => set("rating", e.target.value)}>
            <option value="">No stars</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n === 1 ? "" : "s"}</option>)}
          </SelectField>
        </Grid>
        {details && <TextField id="rvt" label="Title" optional maxLength={100} value={v.title} onChange={(e) => set("title", e.target.value)} />}
        <TextArea id="rvx" label="Review" required maxLength={600} rows={4} value={v.text} onChange={(e) => set("text", e.target.value)} />
        {details && (
          <Grid cols={3}>
            <TextField id="rvpr" label="Product (SKU or link name)" optional maxLength={120} value={v.product} onChange={(e) => set("product", e.target.value)} />
            <TextField id="rvo" label="Order number" optional maxLength={40} hint="Marks “Verified purchase” when it is a real order." value={v.order_number} onChange={(e) => set("order_number", e.target.value)} />
            <TextField id="rvd" label="Date written" optional type="date" value={v.review_date} onChange={(e) => set("review_date", e.target.value)} />
          </Grid>
        )}
        <Grid>
          <TextField id="rvs" label="Where it came from (only you see this)" optional maxLength={80} placeholder="WhatsApp message, Google review…" value={v.source} onChange={(e) => set("source", e.target.value)} />
          <TextField id="rvpos" label="Order" type="number" value={v.position} hint="Lower numbers come first." onChange={(e) => set("position", Number(e.target.value) || 0)} />
        </Grid>
        <Checkbox label="Published (shown on the website)" checked={v.published} onChange={(e) => set("published", e.target.checked)} />
        {err && <Notice tone="danger" icon="alert">{err}</Notice>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
