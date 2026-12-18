"use client";
// Admin → Products → Add / Edit. Every field the product API accepts: name, link name, SKU, category and type,
// brand, description, highlights, specifications, prices, stock, ages, badge, visibility, tags, search-engine text,
// options (colour, size…) with their own SKU, price and stock, and – once saved – the photos.
// With options, the product's stock is the total of its options (the server keeps it so).
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AdminError, adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { AGES, rs } from "@/lib/admin/labels";
import { url } from "@/lib/addresses";
import { Badge, Button, ButtonLink, Checkbox, cn, fieldClass, Notice, SelectField, TextArea, TextField } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../../AdminProvider";
import { ErrorBox, Loading, NoAccess, PageHeader, Panel, Toggle } from "../../ui";
import { ProductImages } from "./ProductImages";
import { ARTS, BADGES, COLORS, type AdminBrand, type AdminCategory, type AdminImage, type AdminProduct } from "./shared";

interface VRow { key: string; id: number | null; name: string; sku: string; price: string; compare_at: string; stock: string; active: boolean }
interface F {
  name: string; slug: string; sku: string; category_id: string; subcategory: string; brand_id: string; description: string;
  features: string[]; specs: [string, string][]; price: string; compare_at: string; stock: string; ages: string[];
  badge: string; featured: boolean; active: boolean; tags: string; art: string; color: string; seo_title: string; seo_description: string;
  variant_label: string; variants: VRow[];
}
const blank: F = {
  name: "", slug: "", sku: "", category_id: "", subcategory: "", brand_id: "", description: "", features: [], specs: [], price: "", compare_at: "", stock: "0",
  ages: [], badge: "", featured: false, active: true, tags: "", art: "blocks", color: "pink", seo_title: "", seo_description: "", variant_label: "", variants: [],
};
let keySeq = 0; const newKey = () => "v" + ++keySeq;
const toForm = (p: AdminProduct): F => ({
  name: p.name, slug: p.slug, sku: p.sku || "", category_id: p.category_id ? String(p.category_id) : "", subcategory: p.subcategory?.name || "",
  brand_id: p.brand_id ? String(p.brand_id) : "", description: p.description || "", features: p.features || [], specs: p.specs || [],
  price: String(p.price), compare_at: p.compare_at ? String(p.compare_at) : "", stock: String(p.stock), ages: p.ages || [], badge: p.badge || "",
  featured: p.featured, active: p.active, tags: p.tags || "", art: p.art || "blocks", color: p.color || "pink",
  seo_title: p.seo?.title || "", seo_description: p.seo?.description || "", variant_label: p.variant_label || "",
  variants: (p.variantOptions || []).map((v) => ({ key: newKey(), id: v.id, name: v.name, sku: v.sku || "", price: v.own_price === null ? "" : String(v.own_price), compare_at: v.own_compare_at === null ? "" : String(v.own_compare_at), stock: String(v.stock), active: v.active })),
});
// what the server is sent (also used to tell whether anything changed)
const toBody = (f: F) => ({
  name: f.name.trim(), slug: f.slug.trim(), sku: f.sku.trim(), category_id: f.category_id || null, subcategory: f.subcategory.trim(), brand_id: f.brand_id || null,
  description: f.description, features: f.features.map((x) => x.trim()).filter(Boolean), specs: f.specs.map(([a, b]) => [a.trim(), b.trim()]).filter(([a, b]) => a && b),
  price: f.price, compare_at: f.compare_at, stock: f.stock, ages: f.ages, badge: f.badge, featured: f.featured, active: f.active, tags: f.tags,
  art: f.art, color: f.color, seo_title: f.seo_title.trim(), seo_description: f.seo_description.trim(), variant_label: f.variant_label.trim(),
  variants: f.variants.map((v) => ({ id: v.id, name: v.name.trim(), sku: v.sku.trim(), price: v.price, compare_at: v.compare_at, stock: v.stock || "0", active: v.active })),
});

export function ProductForm({ id }: { id: number | null }) {
  const { can, toast, confirm } = useAdmin();
  const router = useRouter();
  const allowed = can("products");
  const prod = useAdminData<AdminProduct>(allowed && id ? `/products/${id}` : null);
  const cats = useAdminData<{ items: AdminCategory[] }>(allowed ? "/categories" : null);
  const brands = useAdminData<{ items: AdminBrand[]; ready?: boolean }>(allowed ? "/brands" : null);
  const [f, setF] = useState<F | null>(id ? null : blank);
  const [initial, setInitial] = useState<string>(JSON.stringify(toBody(blank)));
  const [images, setImages] = useState<AdminImage[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [subs, setSubs] = useState<string[]>([]);

  useEffect(() => {
    if (!prod.data) return;
    const x = toForm(prod.data); setF(x); setInitial(JSON.stringify(toBody(x))); setImages(prod.data.images || []);
  }, [prod.data]);
  // types already used in the chosen category (suggestions for "Type")
  useEffect(() => {
    if (!f?.category_id) { setSubs([]); return; }
    adminApi<{ items: { name: string }[] }>(`/categories/${f.category_id}/subcategories`).then((r) => setSubs(r.items.map((s) => s.name))).catch(() => setSubs([]));
  }, [f?.category_id]);
  const dirty = f !== null && JSON.stringify(toBody(f)) !== initial;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const activeVariants = useMemo(() => (f ? f.variants.filter((v) => v.active) : []), [f]);
  const variantTotal = activeVariants.reduce((a, v) => a + (Number(v.stock) || 0), 0);

  if (!allowed) return <NoAccess />;
  if (prod.error) return <><PageHeader title="Product" back={["/admin/products", "Products"]} /><ErrorBox error={prod.error} retry={prod.reload} /></>;
  if (!f) return <><PageHeader title="Product" back={["/admin/products", "Products"]} /><Loading rows={8} /></>;

  const set = <K extends keyof F>(k: K, v: F[K]) => setF((x) => (x ? { ...x, [k]: v } : x));
  const p = prod.data;

  async function save(e?: FormEvent) {
    e?.preventDefault(); if (!f) return;
    setErr("");
    if (f.name.trim().length < 2) { setErr("Product name is required."); return; }
    if (f.price === "" || Number(f.price) < 0) { setErr("Enter a valid price."); return; }
    if (f.compare_at && Number(f.compare_at) <= Number(f.price)) { setErr("“Was price” must be higher than the price, or empty."); return; }
    setSaving(true);
    try {
      const body = toBody(f);
      if (id) {
        await adminApi(`/products/${id}`, { method: "PUT", body });
        toast("Product saved"); await prod.reload();
      } else {
        const r = await adminApi<{ id: number }>("/products", { method: "POST", body });
        setInitial(JSON.stringify(body));
        toast("Product added. Now add its photos.");
        router.replace(`/admin/products/${r.id}`); return;
      }
    } catch (x) { setErr(errorText(x)); toast(errorText(x), "error"); }
    setSaving(false);
  }
  async function remove() {
    if (!id || !p) return;
    if (!(await confirm({ title: `Delete “${p.name}”?`, text: "The product and its photos are deleted. This cannot be undone.", yes: "Delete product", danger: true }))) return;
    try { await adminApi(`/products/${id}`, { method: "DELETE" }); }
    catch (x) {
      if (x instanceof AdminError && x.status === 409) {
        if (!(await confirm({ title: "This product is in orders", text: <>{x.message}<br /><br />The orders keep their own copy of the name and price.</>, yes: "Delete anyway", danger: true }))) return;
        try { await adminApi(`/products/${id}?force=1`, { method: "DELETE" }); } catch (y) { toast(errorText(y), "error"); return; }
      } else { toast(errorText(x), "error"); return; }
    }
    setInitial(JSON.stringify(toBody(f!))); toast("Product deleted"); router.replace("/admin/products");
  }

  const catItems = cats.data?.items || []; const brandItems = brands.data?.items || [];
  const hasVariants = activeVariants.length > 0;
  const addVariant = () => set("variants", [...f.variants, { key: newKey(), id: null, name: "", sku: f.sku ? `${f.sku}-${f.variants.length + 1}` : "", price: "", compare_at: "", stock: "0", active: true }]);
  const setV = (key: string, patch: Partial<VRow>) => set("variants", f.variants.map((v) => (v.key === key ? { ...v, ...patch } : v)));
  const moveV = (i: number, d: -1 | 1) => { const n = [...f.variants]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; set("variants", n); };

  return (
    <form onSubmit={save} noValidate className="pb-24">
      <PageHeader back={["/admin/products", "Products"]} title={id ? p?.name || "Product" : "Add product"}
        text={id && p ? <>Added {new Date(p.created_at).toLocaleDateString("en-PK", { dateStyle: "medium" })}{p.inOrders ? ` · in ${p.inOrders} order${p.inOrders === 1 ? "" : "s"}` : " · not in any order yet"}</> : "Fill in the details, save, then add photos."}
        actions={id && p && <>
          {p.active && <ButtonLink variant="secondary" href={url.product(p.slug)} target="_blank" rel="noopener"><Icon name="external" size={14} />View in shop</ButtonLink>}
          <Button variant="danger" onClick={remove}><Icon name="trash" size={14} />Delete</Button>
        </>} />
      {err && <Notice tone="danger" icon="alert" className="mb-5">{err}</Notice>}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Panel title="Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField id="pf-name" wrap="sm:col-span-2" label="Product name" required maxLength={140} value={f.name} onChange={(e) => set("name", e.target.value)} />
              <TextField id="pf-sku" label="SKU" maxLength={60} value={f.sku} onChange={(e) => set("sku", e.target.value)} hint="Your own product code. Photos can be matched by SKU." />
              <TextField id="pf-slug" label="Link name" optional maxLength={140} value={f.slug} onChange={(e) => set("slug", e.target.value)} hint={f.slug ? `zeekaboo.com/product/${f.slug}` : "Made from the name when empty."} />
              <TextArea id="pf-desc" wrap="sm:col-span-2" label="Description" rows={6} maxLength={4000} value={f.description} onChange={(e) => set("description", e.target.value)} />
            </div>
          </Panel>

          <Panel title="Highlights & specifications">
            <ListEditor label="Highlights" hint="Short points shown next to the price (up to 12)." items={f.features} max={12} placeholder="e.g. Rechargeable battery, 40 min play"
              onChange={(v) => set("features", v)} />
            <div className="mt-6">
              <p className="mb-1 text-[13px] font-medium text-ink-2">Specifications</p>
              <p className="mb-3 text-[13px] text-ink-3">Label and value, e.g. Material · ABS plastic (up to 20).</p>
              <ul className="space-y-2">
                {f.specs.map(([a, b], i) => (
                  <li key={i} className="flex gap-2">
                    <input aria-label={`Specification ${i + 1} label`} className={cn(fieldClass, "h-10 w-2/5 text-sm")} maxLength={60} value={a} placeholder="Label" onChange={(e) => set("specs", f.specs.map((s, j) => (j === i ? [e.target.value, s[1]] : s)))} />
                    <input aria-label={`Specification ${i + 1} value`} className={cn(fieldClass, "h-10 flex-1 text-sm")} maxLength={200} value={b} placeholder="Value" onChange={(e) => set("specs", f.specs.map((s, j) => (j === i ? [s[0], e.target.value] : s)))} />
                    <RowBtn label="Remove specification" icon="close" onClick={() => set("specs", f.specs.filter((_, j) => j !== i))} />
                  </li>
                ))}
              </ul>
              {f.specs.length < 20 && <Button size="sm" variant="ghost" className="mt-2" onClick={() => set("specs", [...f.specs, ["", ""]])}><Icon name="plus" size={14} />Add specification</Button>}
            </div>
          </Panel>

          {id ? <ProductImages productId={id} name={f.name} images={images} onChange={setImages} />
            : <Panel title="Photos"><p className="text-sm text-ink-3">Save the product first, then add its photos here.</p></Panel>}

          <Panel title="Options" actions={<span className="text-xs text-ink-3">colour, size…</span>}>
            <p className="mb-4 text-[13px] text-ink-3">Add options when customers must choose one (e.g. Red / Blue). Each option has its own stock; leave its price empty to use the product price. Options that are already in orders are switched off instead of deleted.</p>
            {(f.variants.length > 0 || f.variant_label) && (
              <TextField id="pf-vlabel" label="Option type" maxLength={40} placeholder="e.g. Colour, Size" value={f.variant_label} onChange={(e) => set("variant_label", e.target.value)} wrap="mb-4 max-w-xs" />
            )}
            {f.variants.length > 0 && (
              <div className="-mx-5 overflow-x-auto px-5">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="text-left text-xs text-ink-3"><tr>
                    <th className="pb-2 font-medium">Name</th><th className="pb-2 font-medium">SKU</th><th className="pb-2 font-medium">Price</th><th className="pb-2 font-medium">Was</th><th className="pb-2 font-medium">Stock</th><th className="pb-2 font-medium">On</th><th className="pb-2"><span className="sr-only">Order and remove</span></th>
                  </tr></thead>
                  <tbody>
                    {f.variants.map((v, i) => (
                      <tr key={v.key} className={cn(!v.active && "opacity-60")}>
                        <td className="py-1 pr-2"><input aria-label="Option name" className={cn(fieldClass, "h-9 text-sm")} maxLength={80} value={v.name} placeholder="e.g. Red" onChange={(e) => setV(v.key, { name: e.target.value })} /></td>
                        <td className="py-1 pr-2"><input aria-label="Option SKU" className={cn(fieldClass, "h-9 text-sm")} maxLength={80} value={v.sku} onChange={(e) => setV(v.key, { sku: e.target.value })} /></td>
                        <td className="py-1 pr-2"><input aria-label="Option price" className={cn(fieldClass, "h-9 w-24 text-sm")} type="number" min={0} inputMode="numeric" value={v.price} placeholder={f.price || "—"} onChange={(e) => setV(v.key, { price: e.target.value })} /></td>
                        <td className="py-1 pr-2"><input aria-label="Option was price" className={cn(fieldClass, "h-9 w-24 text-sm")} type="number" min={0} inputMode="numeric" value={v.compare_at} disabled={v.price === ""} title={v.price === "" ? "Uses the product's was price" : undefined} onChange={(e) => setV(v.key, { compare_at: e.target.value })} /></td>
                        <td className="py-1 pr-2"><input aria-label="Option stock" className={cn(fieldClass, "h-9 w-20 text-sm")} type="number" min={0} inputMode="numeric" value={v.stock} onChange={(e) => setV(v.key, { stock: e.target.value })} /></td>
                        <td className="py-1 pr-2"><input type="checkbox" aria-label="Option on sale" className="size-4 accent-cobalt" checked={v.active} onChange={(e) => setV(v.key, { active: e.target.checked })} /></td>
                        <td className="whitespace-nowrap py-1">
                          <RowBtn label="Move up" icon="chevU" disabled={i === 0} onClick={() => moveV(i, -1)} />
                          <RowBtn label="Move down" icon="chevD" disabled={i === f.variants.length - 1} onClick={() => moveV(i, 1)} />
                          <RowBtn label="Remove option" icon="trash" onClick={() => set("variants", f.variants.filter((x) => x.key !== v.key))} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Button size="sm" variant="secondary" className="mt-3" onClick={addVariant}><Icon name="plus" size={14} />Add option</Button>
            {hasVariants && <p className="mt-3 text-[13px] text-ink-3">Total stock of the options that are on: <b className="text-ink">{variantTotal}</b></p>}
          </Panel>

          <Panel title="Search engines">
            <div className="space-y-4">
              <TextField id="pf-seot" label="Page title" optional maxLength={160} value={f.seo_title} onChange={(e) => set("seo_title", e.target.value)} hint={`${f.seo_title.length}/160 · empty: “${f.name || "Product name"} | Zeekaboo”`} />
              <TextArea id="pf-seod" label="Description" optional rows={3} maxLength={320} value={f.seo_description} onChange={(e) => set("seo_description", e.target.value)} hint={`${f.seo_description.length}/320 · empty: the start of the product description`} />
              <TextField id="pf-tags" label="Search words (tags)" optional maxLength={400} value={f.tags} onChange={(e) => set("tags", e.target.value)} hint="Separated by commas. Help the shop search find this product." />
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Visibility">
            <div className="space-y-4">
              <Toggle checked={f.active} onChange={(v) => set("active", v)} label="Show in shop" hint="Hidden products keep their orders and can be shown again." />
              <Toggle checked={f.featured} onChange={(v) => set("featured", v)} label="Top pick" hint="Shown first and in “Featured”." />
              <SelectField id="pf-badge" label="Badge" value={f.badge} onChange={(e) => set("badge", e.target.value)}>
                {BADGES.map((b) => <option key={b} value={b}>{b || "No badge"}</option>)}
              </SelectField>
            </div>
          </Panel>

          <Panel title="Price & stock">
            <div className="grid grid-cols-2 gap-4">
              <TextField id="pf-price" label="Price (Rs)" type="number" min={0} inputMode="numeric" required value={f.price} onChange={(e) => set("price", e.target.value)} />
              <TextField id="pf-was" label="Was price" optional type="number" min={0} inputMode="numeric" value={f.compare_at} onChange={(e) => set("compare_at", e.target.value)} />
              <p className="col-span-2 -mt-2 text-[13px] text-ink-3">Fill in “was price” only if the product really sold for that price before.{f.compare_at && Number(f.compare_at) > Number(f.price) && Number(f.price) > 0 && <> Shown as <b className="text-berry">{Math.round((1 - Number(f.price) / Number(f.compare_at)) * 100)}% off</b>.</>}</p>
              {hasVariants ? (
                <div className="col-span-2 rounded-field bg-sand px-3.5 py-3 text-sm"><span className="text-ink-3">Stock</span> <b>{variantTotal}</b> <span className="text-ink-3">– the total of the options above</span></div>
              ) : (
                <TextField id="pf-stock" wrap="col-span-2" label="Stock" type="number" min={0} inputMode="numeric" value={f.stock} onChange={(e) => set("stock", e.target.value)} hint={id ? "Changes are logged in the stock history." : undefined} />
              )}
            </div>
          </Panel>

          <Panel title="Organisation">
            <div className="space-y-4">
              <SelectField id="pf-cat" label="Category" value={f.category_id} onChange={(e) => set("category_id", e.target.value)}>
                <option value="">No category</option>{catItems.map((c) => <option key={c.id} value={c.id}>{c.name}{c.active ? "" : " (hidden)"}</option>)}
              </SelectField>
              <div>
                <TextField id="pf-sub" label="Type" optional list="pf-subs" maxLength={80} value={f.subcategory} onChange={(e) => set("subcategory", e.target.value)} placeholder="e.g. Building blocks" hint="A finer group inside the category (a shop filter)." />
                <datalist id="pf-subs">{subs.map((s) => <option key={s} value={s} />)}</datalist>
              </div>
              {brands.data?.ready !== false && (
                <SelectField id="pf-brand" label="Brand" value={f.brand_id} onChange={(e) => set("brand_id", e.target.value)}>
                  <option value="">No brand</option>{brandItems.map((b) => <option key={b.id} value={b.id}>{b.name}{b.active ? "" : " (hidden)"}</option>)}
                </SelectField>
              )}
              <fieldset>
                <legend className="mb-2 text-[13px] font-medium text-ink-2">Ages</legend>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {AGES.map((a) => <Checkbox key={a} label={`${a} yrs`} checked={f.ages.includes(a)} onChange={(e) => set("ages", e.target.checked ? [...f.ages, a] : f.ages.filter((x) => x !== a))} />)}
                </div>
              </fieldset>
            </div>
          </Panel>

          <Panel title="Drawing without a photo">
            <p className="mb-3 text-[13px] text-ink-3">Until real photos are added, the shop shows this plain drawing labelled “Photo coming soon” – never a photo of a different product.</p>
            <div className="grid grid-cols-2 gap-3">
              <SelectField id="pf-art" label="Drawing" value={f.art} onChange={(e) => set("art", e.target.value)}>{ARTS.map((a) => <option key={a} value={a}>{a}</option>)}</SelectField>
              <SelectField id="pf-color" label="Colour" value={f.color} onChange={(e) => set("color", e.target.value)}>{COLORS.map((c) => <option key={c} value={c}>{c}</option>)}</SelectField>
            </div>
          </Panel>

          {id && p && (
            <Panel title="Summary">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-ink-3">Status</dt><dd>{p.active ? <Badge tone="sage">Shown</Badge> : <Badge>Hidden</Badge>}</dd>
                <dt className="text-ink-3">Price</dt><dd>{rs(p.price)}</dd>
                <dt className="text-ink-3">Stock</dt><dd>{p.stock}</dd>
                <dt className="text-ink-3">Photos</dt><dd>{images.length}</dd>
                <dt className="text-ink-3">In orders</dt><dd>{p.inOrders || 0}</dd>
              </dl>
              {can("inventory") && <a href={`/admin/inventory?product=${p.id}`} className="mt-3 inline-block text-sm underline underline-offset-4">Stock history</a>}
            </Panel>
          )}
        </div>
      </div>

      <div className={cn("fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur transition-transform lg:left-64", dirty || !id ? "translate-y-0" : "translate-y-full")}>
        <div className="flex items-center justify-end gap-3">
          <span className="mr-auto text-sm text-ink-3">{dirty ? "You have unsaved changes." : ""}</span>
          {id && dirty && <Button variant="secondary" onClick={() => { if (p) setF(toForm(p)); setErr(""); }}>Discard</Button>}
          <Button type="submit" busy={saving}>{saving ? "Saving…" : id ? "Save changes" : "Add product"}</Button>
        </div>
      </div>
    </form>
  );
}

function RowBtn({ label, icon, onClick, disabled }: { label: string; icon: string; onClick(): void; disabled?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="inline-grid size-9 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-sand hover:text-ink disabled:opacity-30">
      <Icon name={icon} size={15} />
    </button>
  );
}

function ListEditor({ label, hint, items, onChange, max, placeholder }: { label: string; hint?: ReactNode; items: string[]; onChange(v: string[]): void; max: number; placeholder?: string }) {
  return (
    <div>
      <p className="mb-1 text-[13px] font-medium text-ink-2">{label}</p>
      {hint && <p className="mb-3 text-[13px] text-ink-3">{hint}</p>}
      <ul className="space-y-2">
        {items.map((x, i) => (
          <li key={i} className="flex gap-2">
            <input aria-label={`${label} ${i + 1}`} className={cn(fieldClass, "h-10 text-sm")} maxLength={160} value={x} placeholder={placeholder} onChange={(e) => onChange(items.map((y, j) => (j === i ? e.target.value : y)))} />
            <RowBtn label={`Remove ${label.toLowerCase()} ${i + 1}`} icon="close" onClick={() => onChange(items.filter((_, j) => j !== i))} />
          </li>
        ))}
      </ul>
      {items.length < max && <Button size="sm" variant="ghost" className="mt-2" onClick={() => onChange([...items, ""])}><Icon name="plus" size={14} />Add {label.toLowerCase().replace(/s$/, "")}</Button>}
    </div>
  );
}
