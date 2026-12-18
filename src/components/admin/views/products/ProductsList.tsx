"use client";
// Admin → Products: search and filters (kept in the address bar), the product table, and bulk changes for the
// ticked products (POST /api/admin/products/bulk). Products in orders are never deleted in bulk: the server skips them.
import { useMemo, useState } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { rs } from "@/lib/admin/labels";
import { Badge, Button, ButtonLink, cn, fieldClass } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../../AdminProvider";
import { DataTable, ErrorBox, Loading, Modal, NoAccess, PageHeader, Pagination, Panel, SearchInput, Select, Thumb, useQueryState, type Column } from "../../ui";
import type { AdminBrand, AdminCategory, AdminProduct, ProductPage } from "./shared";

type Bulk = "show" | "hide" | "feature" | "unfeature" | "category" | "brand" | "price" | "delete";

export function ProductsList() {
  const { can, toast, confirm } = useAdmin();
  const qs = useQueryState();
  const q = qs.get("q"), cat = qs.get("cat"), brand = qs.get("brand"), status = qs.get("status"), stock = qs.get("stock");
  const page = Math.max(1, Number(qs.get("page", "1")) || 1);
  const path = useMemo(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q); if (cat) p.set("cat", cat); if (brand) p.set("brand", brand); if (status) p.set("status", status); if (stock) p.set("stock", stock);
    p.set("page", String(page));
    return "/products?" + p.toString();
  }, [q, cat, brand, status, stock, page]);
  const allowed = can("products");
  const { data, error, loading, reload } = useAdminData<ProductPage>(allowed ? path : null);
  const cats = useAdminData<{ items: AdminCategory[] }>(allowed ? "/categories" : null);
  const brands = useAdminData<{ items: AdminBrand[]; ready?: boolean }>(allowed ? "/brands" : null);
  const [sel, setSel] = useState<Set<string | number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<null | "category" | "brand" | "price">(null);
  const [value, setValue] = useState("");

  if (!allowed) return <NoAccess />;

  async function bulk(action: Bulk, v?: string | number | null) {
    const ids = [...sel].map(Number);
    setBusy(true);
    try {
      const r = await adminApi<{ changed: number; skipped: number[] }>("/products/bulk", { method: "POST", body: { ids, action, value: v } });
      const skipped = r.skipped?.length ? ` ${r.skipped.length} skipped because ${r.skipped.length === 1 ? "it is" : "they are"} in orders – hide ${r.skipped.length === 1 ? "it" : "them"} instead.` : "";
      toast(`${r.changed} product${r.changed === 1 ? "" : "s"} updated.${skipped}`, r.skipped?.length ? "error" : "ok");
      setSel(new Set(r.skipped || [])); setDialog(null); setValue(""); reload();
    } catch (e) { toast(errorText(e), "error"); }
    setBusy(false);
  }
  async function bulkDelete() {
    if (!(await confirm({ title: `Delete ${sel.size} product${sel.size === 1 ? "" : "s"}?`, text: "Their photos are deleted too. Products that are in orders are skipped (hide those instead). This cannot be undone.", yes: "Delete", danger: true }))) return;
    bulk("delete");
  }
  async function applyDialog() {
    if (dialog === "price") {
      const pct = Number(value);
      if (!Number.isFinite(pct) || pct === 0 || pct < -90 || pct > 300) { toast("Enter a percentage from -90 to 300 (not 0).", "error"); return; }
      if (!(await confirm({ title: `Change ${sel.size} price${sel.size === 1 ? "" : "s"} by ${pct > 0 ? "+" : ""}${pct}%?`, text: "New prices are rounded to the nearest Rs 10. A \"was\" price is kept only while it is still higher than the new price — no \"was\" price is ever added.", yes: "Change prices" }))) return;
      bulk("price", pct);
    } else if (dialog) bulk(dialog, value || null);
  }

  const catItems = cats.data?.items || []; const brandItems = brands.data?.items || [];
  const columns: Column<AdminProduct>[] = [
    { key: "name", label: "Product", mobile: "title", render: (p) => (
      <span className="flex items-center gap-3">
        <span className="hidden md:inline"><Thumb src={p.images[0]?.small} /></span>
        <span className="min-w-0"><span className="block font-medium leading-snug">{p.name}</span><span className="block text-xs text-ink-3">{p.sku || "No SKU"}{!p.images.length && " · no photo"}</span></span>
      </span>
    ) },
    { key: "cat", label: "Category", render: (p) => <span className="text-ink-2">{p.category?.name || "—"}{p.subcategory && <span className="block text-xs text-ink-3">{p.subcategory.name}</span>}</span> },
    { key: "brand", label: "Brand", render: (p) => <span className="text-ink-2">{p.brand?.name || "—"}</span> },
    { key: "price", label: "Price", align: "right", render: (p) => (
      <span>{p.variants && p.variants.min !== p.variants.max ? `${rs(p.variants.min)}–${rs(p.variants.max)}` : rs(p.price)}
        {p.compare_at && p.compare_at > p.price && <s className="ml-1.5 text-xs text-ink-3">{rs(p.compare_at)}</s>}</span>
    ) },
    { key: "stock", label: "Stock", align: "right", render: (p) => (
      <span className={cn(p.stock === 0 ? "text-danger" : "")}>{p.stock === 0 ? "Sold out" : p.stock}{p.variants && <span className="block text-xs text-ink-3">{p.variants.count} {p.variants.label.toLowerCase()}s</span>}</span>
    ) },
    { key: "status", label: "Status", render: (p) => (
      <span className="flex flex-wrap gap-1.5">{p.active ? <Badge tone="sage">Shown</Badge> : <Badge>Hidden</Badge>}{p.featured && <Badge tone="honey">Top pick</Badge>}</span>
    ) },
  ];

  return (
    <>
      <PageHeader title="Products" text={data ? `${data.total.toLocaleString("en-US")} product${data.total === 1 ? "" : "s"}` : undefined}
        actions={<>
          <ButtonLink variant="secondary" href="/admin/products/import"><Icon name="upload" size={16} />Import</ButtonLink>
          <ButtonLink href="/admin/products/new"><Icon name="plus" size={16} />Add product</ButtonLink>
        </>} />
      <Panel pad={false}>
        <div className="flex flex-wrap gap-2 border-b border-line p-4">
          <SearchInput value={q} onChange={(v) => qs.set({ q: v })} placeholder="Search name or SKU" className="w-full sm:w-64" />
          <Select label="Category" value={cat} onChange={(v) => qs.set({ cat: v })} className="w-[calc(50%-4px)] sm:w-44">
            <option value="">All categories</option>{catItems.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          {brandItems.length > 0 && (
            <Select label="Brand" value={brand} onChange={(v) => qs.set({ brand: v })} className="w-[calc(50%-4px)] sm:w-40">
              <option value="">All brands</option>{brandItems.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          )}
          <Select label="Status" value={status} onChange={(v) => qs.set({ status: v })} className="w-[calc(50%-4px)] sm:w-36">
            <option value="">Shown & hidden</option><option value="active">Shown in shop</option><option value="hidden">Hidden</option>
          </Select>
          <Select label="Stock" value={stock} onChange={(v) => qs.set({ stock: v })} className="w-[calc(50%-4px)] sm:w-36">
            <option value="">Any stock</option><option value="low">Low or sold out</option>
          </Select>
          {(q || cat || brand || status || stock) && <Button variant="ghost" size="sm" className="h-10" onClick={() => qs.set({ q: null, cat: null, brand: null, status: null, stock: null })}>Clear filters</Button>}
        </div>

        {sel.size > 0 && (
          <div className="sticky top-16 z-10 flex flex-wrap items-center gap-2 border-b border-line bg-sand px-4 py-2.5 text-sm" role="region" aria-label="Bulk actions">
            <span className="mr-1 font-medium">{sel.size} selected</span>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => bulk("show")}>Show</Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => bulk("hide")}>Hide</Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => bulk("feature")}>Top pick</Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => bulk("unfeature")}>Not top pick</Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => { setValue(""); setDialog("category"); }}>Category…</Button>
            {brandItems.length > 0 && <Button size="sm" variant="secondary" disabled={busy} onClick={() => { setValue(""); setDialog("brand"); }}>Brand…</Button>}
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => { setValue(""); setDialog("price"); }}>Price %…</Button>
            <Button size="sm" variant="danger" disabled={busy} onClick={bulkDelete}><Icon name="trash" size={14} />Delete</Button>
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setSel(new Set())}>Clear selection</Button>
          </div>
        )}

        {error && <div className="p-4"><ErrorBox error={error} retry={reload} /></div>}
        {loading && !data ? <div className="p-4"><Loading /></div> : data && (
          <>
            <DataTable rows={data.items} columns={columns} rowKey={(p) => p.id} href={(p) => `/admin/products/${p.id}`} selected={sel} onSelect={setSel} caption="Products"
              empty={q || cat || brand || status || stock ? "No products match these filters." : <>No products yet. <a className="underline" href="/admin/products/new">Add the first one</a> or <a className="underline" href="/admin/products/import">import a list</a>.</>} />
            <Pagination total={data.total} limit={data.limit} page={data.page} onPage={(p) => qs.set({ page: p })} />
          </>
        )}
      </Panel>

      <Modal open={dialog !== null} onClose={() => setDialog(null)} title={dialog === "category" ? "Move to category" : dialog === "brand" ? "Set brand" : "Change prices"}
        footer={<><Button variant="secondary" onClick={() => setDialog(null)}>Cancel</Button><Button busy={busy} onClick={applyDialog}>Apply to {sel.size}</Button></>}>
        {dialog === "category" && (
          <label className="block text-sm"><span className="mb-1.5 block font-medium text-ink-2">Category</span>
            <select className={fieldClass} value={value} onChange={(e) => setValue(e.target.value)}><option value="">No category</option>{catItems.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        )}
        {dialog === "brand" && (
          <label className="block text-sm"><span className="mb-1.5 block font-medium text-ink-2">Brand</span>
            <select className={fieldClass} value={value} onChange={(e) => setValue(e.target.value)}><option value="">No brand</option>{brandItems.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        )}
        {dialog === "price" && (
          <label className="block text-sm"><span className="mb-1.5 block font-medium text-ink-2">Change by (%)</span>
            <input className={fieldClass} type="number" inputMode="decimal" min={-90} max={300} placeholder="e.g. -10 or 15" value={value} onChange={(e) => setValue(e.target.value)} />
            <span className="mt-1.5 block text-[13px] text-ink-3">Negative lowers prices, positive raises them. Prices are rounded to the nearest Rs 10.</span></label>
        )}
      </Modal>
    </>
  );
}
