"use client";
// Brands: list, add / edit (name, link name, description, featured, order, shown), logo, delete. Deleting a brand keeps
// its products (they simply have no brand afterwards).
import { useState, type FormEvent } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { Badge, Button, Notice, TextArea, TextField } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";
import { DataTable, ErrorBox, Loading, Modal, NoAccess, PageHeader, Panel, SearchInput, Thumb, Toggle, type Column } from "../ui";
import { Empty, Grid, UploadButton } from "./_shared";

interface Brand { id: number; slug: string; name: string; description: string; logo: string; featured: boolean; position: number; active: boolean; product_count: number }

export function Brands() {
  const { can } = useAdmin();
  const { data, error, loading, reload } = useAdminData<{ items: Brand[]; ready: boolean }>(can("brands") ? "/brands" : null);
  const [edit, setEdit] = useState<Brand | null>(null);
  const [q, setQ] = useState("");
  if (!can("brands")) return <NoAccess />;
  const rows = (data?.items || []).filter((b) => !q || b.name.toLowerCase().includes(q.toLowerCase()));
  const cols: Column<Brand>[] = [
    { key: "name", label: "Brand", mobile: "title", render: (b) => <span className="flex items-center gap-3"><Thumb src={b.logo} /><span><span className="block font-medium">{b.name}</span><span className="block text-xs text-ink-3">/brand/{b.slug}</span></span></span> },
    { key: "products", label: "Products", align: "right", render: (b) => b.product_count },
    { key: "state", label: "Status", render: (b) => <span className="flex flex-wrap gap-1.5">{b.active ? <Badge tone="sage">Shown</Badge> : <Badge>Hidden</Badge>}{b.featured && <Badge tone="honey">Featured</Badge>}</span> },
    { key: "edit", label: <span className="sr-only">Edit</span>, align: "right", render: (b) => <Button size="sm" variant="secondary" onClick={() => setEdit(b)}>Edit</Button> },
  ];
  const blank: Brand = { id: 0, slug: "", name: "", description: "", logo: "", featured: false, position: data?.items.length || 0, active: true, product_count: 0 };
  return (
    <>
      <PageHeader title="Brands" text="Featured brands appear first on the Brands page." actions={data?.ready !== false && <Button onClick={() => setEdit(blank)}><Icon name="plus" size={16} />Add brand</Button>} />
      {error && <ErrorBox error={error} retry={reload} />}
      {data && !data.ready && <Notice tone="honey" icon="info">Brands need the database update database/migrations/009_catalog_v6.sql. Run it once, then reload this page.</Notice>}
      {loading && !data ? <Loading /> : data?.ready && (
        <Panel pad={false} title={<SearchInput value={q} onChange={setQ} placeholder="Search brands" className="w-64 max-w-full" />}>
          {rows.length || q ? <DataTable rows={rows} columns={cols} rowKey={(b) => b.id} empty="No brand matches your search." caption="Brands" />
            : <Empty icon="star" title="No brands yet" text="Add the brands you sell, then choose a brand on each product." />}
        </Panel>
      )}
      {edit && <BrandForm key={edit.id || "new"} b={edit} onClose={() => setEdit(null)} onChanged={reload} />}
    </>
  );
}

function BrandForm({ b, onClose, onChanged }: { b: Brand; onClose(): void; onChanged(): void }) {
  const { toast, confirm } = useAdmin();
  const [v, setV] = useState(b);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = <K extends keyof Brand>(k: K, x: Brand[K]) => setV((o) => ({ ...o, [k]: x }));
  async function save(e?: FormEvent) {
    e?.preventDefault(); setBusy(true); setErr("");
    const body = { name: v.name, slug: v.slug, description: v.description, featured: v.featured, position: v.position, active: v.active };
    try { await adminApi(b.id ? `/brands/${b.id}` : "/brands", { method: b.id ? "PUT" : "POST", body }); toast(b.id ? "Brand saved" : "Brand added"); onChanged(); onClose(); }
    catch (x) { setErr(errorText(x)); setBusy(false); }
  }
  async function remove() {
    if (!(await confirm({ title: `Delete “${b.name}”?`, danger: true, yes: "Delete brand", text: b.product_count ? `Its ${b.product_count} product${b.product_count === 1 ? "" : "s"} stay in the shop without a brand.` : "This cannot be undone." }))) return;
    try { await adminApi(`/brands/${b.id}`, { method: "DELETE" }); toast("Brand deleted"); onChanged(); onClose(); } catch (x) { toast(errorText(x), "error"); }
  }
  return (
    <Modal open onClose={onClose} title={b.id ? `Edit ${b.name}` : "New brand"}
      footer={<>{b.id > 0 && <Button variant="danger" className="mr-auto" onClick={remove}>Delete</Button>}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button busy={busy} onClick={() => save()}>Save</Button></>}>
      <form onSubmit={save} className="space-y-4">
        <Grid>
          <TextField id="bn" label="Name" required maxLength={100} value={v.name} onChange={(e) => set("name", e.target.value)} />
          <TextField id="bs" label="Link name" maxLength={100} value={v.slug} placeholder="made from the name" onChange={(e) => set("slug", e.target.value)} />
        </Grid>
        <TextArea id="bd" label="Description" optional maxLength={600} rows={3} value={v.description} onChange={(e) => set("description", e.target.value)} />
        <TextField id="bp" label="Order" type="number" value={v.position} hint="Lower numbers come first." onChange={(e) => set("position", Number(e.target.value) || 0)} />
        {b.id > 0 ? (
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-ink-2">Logo</p>
            <div className="flex items-center gap-3">
              {v.logo ? <img src={v.logo} alt="" className="h-12 max-w-32 rounded-media border border-line bg-white object-contain p-1" /> : <span className="text-sm text-ink-3">No logo – the first letter is shown.</span>}
              <UploadButton<{ logo: string }> path={`/brands/${b.id}/logo`} label={v.logo ? "Replace logo" : "Upload logo"} onDone={(r) => { set("logo", r.logo); toast("Logo saved"); onChanged(); }} onError={(m) => toast(m, "error")} />
            </div>
            <p className="mt-1.5 text-[13px] text-ink-3">Only use a logo you are allowed to use (for example, one supplied by the brand or distributor).</p>
          </div>
        ) : <p className="text-[13px] text-ink-3">You can add a logo after saving the brand.</p>}
        <Toggle checked={v.featured} onChange={(x) => set("featured", x)} label="Featured" hint="Shown at the top of the Brands page." />
        <Toggle checked={v.active} onChange={(x) => set("active", x)} label="Shown in the shop" />
        {err && <Notice tone="danger" icon="alert">{err}</Notice>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
