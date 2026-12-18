"use client";
// Categories: shop order (move up / down), shown or hidden, add / edit (name, link name, description, drawing and
// colour used when there is no photo), photo, the types (subcategories) inside each category, and delete.
import { useEffect, useState, type FormEvent } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { Badge, Button, Notice, SelectField, TextArea, TextField } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { ToyArt } from "@/components/shop/product/ProductImage";
import { useAdmin } from "../AdminProvider";
import { ErrorBox, Loading, Modal, NoAccess, PageHeader, Panel, Toggle } from "../ui";
import { Empty, Grid, IconBtn, UploadButton } from "./_shared";

interface Cat { id: number; name: string; slug: string; description: string; art: string; color: string; extra_art: [string, string][]; position: number; active: boolean; image: string; product_count: number }
interface Sub { name: string; products: number; shown: number }
const ARTS = ["bear", "bunny", "rattle", "blocks", "car", "robot", "pot", "kit", "puzzle", "dice", "duck", "train", "scooter", "ball", "gift", "crayons", "drum", "guitar", "piano", "dino", "doll", "kite", "plane", "flask", "palette", "house", "cube", "star", "xylo", "dog", "mic"];
const COLORS = ["pink", "gold", "teal", "sky", "mint", "lav"];
const body = (c: Cat) => ({ name: c.name, slug: c.slug, description: c.description, art: c.art, color: c.color, extra_art: c.extra_art, position: c.position, active: c.active });

export function Categories() {
  const { can, toast, confirm } = useAdmin();
  const { data, error, loading, reload } = useAdminData<{ items: Cat[] }>(can("categories") ? "/categories" : null);
  const [items, setItems] = useState<Cat[]>([]);
  const [edit, setEdit] = useState<Cat | null>(null);
  const [subsOf, setSubsOf] = useState<Cat | null>(null);
  useEffect(() => { if (data) setItems(data.items); }, [data]);
  if (!can("categories")) return <NoAccess />;

  async function move(i: number, d: -1 | 1) {
    const next = [...items]; const j = i + d; if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]]; setItems(next);
    try { await adminApi("/categories/order", { method: "PUT", body: { ids: next.map((c) => c.id) } }); reload(); }
    catch (e) { toast(errorText(e), "error"); reload(); }
  }
  async function toggle(c: Cat) {
    try { await adminApi(`/categories/${c.id}`, { method: "PUT", body: { ...body(c), active: !c.active } }); toast(c.active ? "Category hidden from the shop" : "Category shown in the shop"); reload(); }
    catch (e) { toast(errorText(e), "error"); }
  }
  async function remove(c: Cat) {
    const ok = await confirm({ title: `Delete “${c.name}”?`, danger: true, yes: "Delete category",
      text: c.product_count ? `${c.product_count} product${c.product_count === 1 ? " is" : "s are"} in this category. They stay in the shop but will have no category. Hiding the category is usually better.` : "This cannot be undone." });
    if (!ok) return;
    try { await adminApi(`/categories/${c.id}`, { method: "DELETE" }); toast("Category deleted"); setEdit(null); reload(); }
    catch (e) { toast(errorText(e), "error"); }
  }

  const blank: Cat = { id: 0, name: "", slug: "", description: "", art: "blocks", color: "pink", extra_art: [["ball", "teal"], ["duck", "gold"]], position: items.length, active: true, image: "", product_count: 0 };
  return (
    <>
      <PageHeader title="Categories" text="The order here is the order in the shop’s menus." actions={<Button onClick={() => setEdit(blank)}><Icon name="plus" size={16} />Add category</Button>} />
      {error && <ErrorBox error={error} retry={reload} />}
      {loading && !data ? <Loading /> : (
        <Panel pad={false}>
          {!items.length ? <Empty icon="grid" title="No categories yet" text="Add your first category to start sorting products." /> : (
            <ul className="divide-y divide-line">
              {items.map((c, i) => (
                <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                  <div className="flex flex-col">
                    <IconBtn icon="chevU" label={`Move ${c.name} up`} onClick={() => move(i, -1)} disabled={i === 0} />
                    <IconBtn icon="chevD" label={`Move ${c.name} down`} onClick={() => move(i, 1)} disabled={i === items.length - 1} />
                  </div>
                  <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-media border border-line bg-sand">
                    {c.image ? <img src={c.image} alt="" className="size-full object-cover" /> : <span className="block size-9"><ToyArt art={c.art} /></span>}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium">{c.name}{!c.active && <Badge>Hidden</Badge>}</p>
                    <p className="truncate text-xs text-ink-3">/category/{c.slug} · {c.product_count} product{c.product_count === 1 ? "" : "s"}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setSubsOf(c)}>Types</Button>
                    <Button size="sm" variant="ghost" onClick={() => toggle(c)}>{c.active ? "Hide" : "Show"}</Button>
                    <Button size="sm" variant="secondary" onClick={() => setEdit(c)}>Edit</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
      {edit && <CategoryForm key={edit.id || "new"} c={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} onDelete={() => remove(edit)} onImage={reload} />}
      {subsOf && <Subcategories c={subsOf} onClose={() => setSubsOf(null)} />}
    </>
  );
}

function CategoryForm({ c, onClose, onSaved, onDelete, onImage }: { c: Cat; onClose(): void; onSaved(): void; onDelete(): void; onImage(): void }) {
  const { toast } = useAdmin();
  const [v, setV] = useState(c);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = <K extends keyof Cat>(k: K, x: Cat[K]) => setV((o) => ({ ...o, [k]: x }));
  async function save(e?: FormEvent) {
    e?.preventDefault(); setBusy(true); setErr("");
    try {
      await adminApi(c.id ? `/categories/${c.id}` : "/categories", { method: c.id ? "PUT" : "POST", body: body(v) });
      toast(c.id ? "Category saved" : "Category added"); onSaved();
    } catch (x) { setErr(errorText(x)); setBusy(false); }
  }
  async function removeImage() {
    try { await adminApi(`/categories/${c.id}/image`, { method: "DELETE" }); set("image", ""); toast("Photo removed"); onImage(); }
    catch (x) { toast(errorText(x), "error"); }
  }
  return (
    <Modal open onClose={onClose} title={c.id ? `Edit ${c.name}` : "New category"} wide
      footer={<>{c.id > 0 && <Button variant="danger" className="mr-auto" onClick={onDelete}>Delete</Button>}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button busy={busy} onClick={() => save()}>Save</Button></>}>
      <form onSubmit={save} className="space-y-4">
        <Grid>
          <TextField id="cn" label="Name" required maxLength={80} value={v.name} onChange={(e) => set("name", e.target.value)} />
          <TextField id="cs" label="Link name" maxLength={80} value={v.slug} placeholder="made from the name" hint={`Address: /category/${v.slug || "…"}`} onChange={(e) => set("slug", e.target.value)} />
        </Grid>
        <TextArea id="cd" label="Short description" maxLength={300} rows={3} value={v.description} onChange={(e) => set("description", e.target.value)} />
        <div className="flex flex-wrap items-end gap-4">
          <span className="grid size-20 shrink-0 place-items-center rounded-media border border-line bg-sand"><span className="block size-14"><ToyArt art={v.art} /></span></span>
          <SelectField id="ca" wrap="flex-1 min-w-36" label="Drawing (when there is no photo)" value={v.art} onChange={(e) => set("art", e.target.value)}>{ARTS.map((a) => <option key={a}>{a}</option>)}</SelectField>
          <SelectField id="cc" wrap="flex-1 min-w-36" label="Colour" value={v.color} onChange={(e) => set("color", e.target.value)}>{COLORS.map((a) => <option key={a}>{a}</option>)}</SelectField>
        </div>
        {c.id > 0 ? (
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-ink-2">Photo (optional)</p>
            <div className="flex flex-wrap items-center gap-3">
              {v.image ? <img src={v.image} alt="" className="size-16 rounded-media border border-line object-cover" /> : <span className="text-sm text-ink-3">No photo – the drawing is used.</span>}
              <UploadButton<{ image: string }> path={`/categories/${c.id}/image`} label={v.image ? "Replace photo" : "Upload photo"} onDone={(r) => { set("image", r.image); toast("Photo saved"); onImage(); }} onError={(m) => toast(m, "error")} />
              {v.image && <Button size="sm" variant="ghost" onClick={removeImage}>Remove photo</Button>}
            </div>
          </div>
        ) : <p className="text-[13px] text-ink-3">You can add a photo after saving the category.</p>}
        <Toggle checked={v.active} onChange={(x) => set("active", x)} label="Shown in the shop" hint="Hidden categories and their pages are not shown to customers." />
        {err && <Notice tone="danger" icon="alert">{err}</Notice>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

function Subcategories({ c, onClose }: { c: Cat; onClose(): void }) {
  const { toast, confirm } = useAdmin();
  const { data, error, loading, reload } = useAdminData<{ items: Sub[]; ready: boolean }>(`/categories/${c.id}/subcategories`);
  const [renaming, setRenaming] = useState<{ from: string; to: string } | null>(null);
  async function rename() {
    if (!renaming) return;
    try { const r = await adminApi<{ changed: number }>(`/categories/${c.id}/subcategories`, { method: "PUT", body: renaming }); toast(`Renamed on ${r.changed} product${r.changed === 1 ? "" : "s"}`); setRenaming(null); reload(); }
    catch (e) { toast(errorText(e), "error"); }
  }
  async function remove(s: Sub) {
    if (!(await confirm({ title: `Remove the type “${s.name}”?`, text: `The ${s.products} product${s.products === 1 ? "" : "s"} of this type stay in ${c.name}, without a type.`, yes: "Remove type", danger: true }))) return;
    try { await adminApi(`/categories/${c.id}/subcategories?name=${encodeURIComponent(s.name)}`, { method: "DELETE" }); toast("Type removed"); reload(); }
    catch (e) { toast(errorText(e), "error"); }
  }
  return (
    <Modal open onClose={onClose} title={`Types in ${c.name}`}>
      <p className="mb-4 text-sm text-ink-3">Types come from the “Type” field of each product. Rename one to fix spelling or merge two types (give both the same name).</p>
      {error && <ErrorBox error={error} retry={reload} />}
      {loading && !data ? <Loading rows={3} /> : data && !data.ready ? <Notice tone="honey">Types need the database update 009.</Notice> : !data?.items.length ? <p className="py-6 text-center text-sm text-ink-3">No types in this category yet.</p> : (
        <ul className="divide-y divide-line rounded-card border border-line">
          {data.items.map((s) => (
            <li key={s.name} className="px-4 py-3">
              {renaming?.from === s.name ? (
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); rename(); }}>
                  <input aria-label="New name" autoFocus value={renaming.to} onChange={(e) => setRenaming({ ...renaming, to: e.target.value })} maxLength={80} className="h-9 min-w-0 flex-1 rounded-field border border-line-2 px-3 text-sm focus:border-ink focus:outline-none" />
                  <Button size="sm" type="submit">Save</Button><Button size="sm" variant="ghost" onClick={() => setRenaming(null)}>Cancel</Button>
                </form>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{s.name}</p><p className="text-xs text-ink-3">{s.products} product{s.products === 1 ? "" : "s"} · {s.shown} shown</p></div>
                  <IconBtn icon="edit" label={`Rename ${s.name}`} onClick={() => setRenaming({ from: s.name, to: s.name })} />
                  <IconBtn icon="trash" label={`Remove ${s.name}`} danger onClick={() => remove(s)} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
