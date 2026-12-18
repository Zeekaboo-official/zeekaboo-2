"use client";
// Admin → Products → Import. 1) A product list saved as CSV from Excel or Google Sheets: read in the browser, checked
// by the server first (dry run, nothing saved), then imported in batches of up to 100 rows. A row whose SKU exists
// updates that product; nothing is ever deleted. 2) Photos named after the SKU (ZK-101.jpg, ZK-101-2.jpg…).
import { useState } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { Badge, Button, cn, Notice } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../../AdminProvider";
import { NoAccess, PageHeader, Panel } from "../../ui";
import type { AdminCategory } from "./shared";

const COLS = ["sku", "name", "category", "price", "was_price", "stock", "ages", "description", "badge", "top_pick", "show",
  "subcategory", "brand", "features", "specs", "tags", "seo_title", "seo_description"];
type Row = Record<string, string | number> & { _line: number };
interface Result { line: number; sku: string; action: "create" | "update" | "created" | "updated" | "error"; name?: string; message?: string; id?: number }
interface PhotoResult { file: string; ok: boolean; message?: string; productId?: number; position?: number }

// CSV text (commas, semicolons or tabs; "quoted, values" and line breaks inside quotes) → rows of cells
export function parseCSV(text: string): string[][] {
  text = text.replace(/^\uFEFF/, "");
  const first = text.split(/\r?\n/)[0] || "";
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : first.includes("\t") && !first.includes(",") ? "\t" : ",";
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}
const ALIAS: Record<string, string> = { product: "name", product_name: "name", title: "name", was: "was_price", compare_at: "was_price", old_price: "was_price", quantity: "stock", qty: "stock", age: "ages", featured: "top_pick", active: "show", visible: "show" };
const keyOf = (h: string) => { const k = String(h).trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""); return ALIAS[k] || k; };
// batches of at most 100 rows and about 200 KB, so each request stays small
function batches(rows: Row[]) {
  const out: Row[][] = []; let cur: Row[] = []; let size = 0;
  for (const r of rows) { const n = JSON.stringify(r).length; if (cur.length && (cur.length >= 100 || size + n > 200000)) { out.push(cur); cur = []; size = 0; } cur.push(r); size += n; }
  if (cur.length) out.push(cur);
  return out;
}
const isExtra = (name: string) => /[-_ ]\d{1,2}\.[a-z0-9]+$/i.test(name);

export function ProductImport() {
  const { can, toast } = useAdmin();
  const allowed = can("products");
  const cats = useAdminData<{ items: AdminCategory[] }>(allowed ? "/categories" : null);
  const [rows, setRows] = useState<Row[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [phase, setPhase] = useState<"idle" | "checking" | "checked" | "saving" | "done">("idle");
  const [progress, setProgress] = useState("");
  const [csvErr, setCsvErr] = useState("");
  const [photos, setPhotos] = useState<PhotoResult[] | null>(null);
  const [photoBusy, setPhotoBusy] = useState("");

  if (!allowed) return <NoAccess />;

  async function send(list: Row[], dryRun: boolean) {
    setPhase(dryRun ? "checking" : "saving"); setCsvErr("");
    const all: Result[] = []; const parts = batches(list);
    for (const [i, b] of parts.entries()) {
      setProgress(`${dryRun ? "Checking" : "Saving"}… ${Math.min(i * 100, list.length)} of ${list.length}`);
      try { all.push(...(await adminApi<{ results: Result[] }>("/products/import", { method: "POST", body: { rows: b, dryRun } })).results); }
      catch (e) { setCsvErr(errorText(e)); setResults(all); setPhase(dryRun ? "idle" : "done"); setProgress(""); return; }
    }
    setResults(all); setProgress(""); setPhase(dryRun ? "checked" : "done");
    if (!dryRun) toast("Products imported");
  }
  async function pick(file: File | undefined) {
    setResults([]); setPhase("idle"); setCsvErr("");
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setCsvErr("The file is larger than 5 MB."); return; }
    const grid = parseCSV(await file.text());
    if (grid.length < 2) { setCsvErr("The file needs a first row with column names and at least one product row."); return; }
    const heads = grid[0].map(keyOf);
    if (!heads.includes("sku")) { setCsvErr(`No "sku" column found. The first row must hold the column names: ${COLS.join(", ")}.`); return; }
    const list = grid.slice(1).map((r, i) => { const o: Row = { _line: i + 2 }; heads.forEach((h, j) => { if (COLS.includes(h)) o[h] = (r[j] || "").trim(); }); return o; });
    if (list.length > 5000) { setCsvErr("Up to 5,000 products per file – please split the file."); return; }
    setRows(list); send(list, true);
  }
  function template() {
    const blob = new Blob(["\uFEFF" + COLS.join(",") + "\n"], { type: "text/csv" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "zeekaboo-products-template.csv" });
    document.body.appendChild(a); a.click(); a.remove();
  }
  async function uploadPhotos(list: FileList | null, input: HTMLInputElement) {
    const files = [...(list || [])]; if (!files.length) return;
    // main photos (no -2, -3 … number) first, so each product's first photo is its main one
    files.sort((a, b) => Number(isExtra(a.name)) - Number(isExtra(b.name)) || a.name.localeCompare(b.name, undefined, { numeric: true }));
    const res: PhotoResult[] = [];
    for (let i = 0; i < files.length; i += 4) {
      setPhotoBusy(`Uploading… ${i} of ${files.length} photos`);
      const fd = new FormData(); files.slice(i, i + 4).forEach((f) => fd.append("images", f));
      try { res.push(...(await adminApi<{ results: PhotoResult[] }>("/products/images-by-sku", { method: "POST", body: fd })).results); }
      catch (e) { files.slice(i, i + 4).forEach((f) => res.push({ file: f.name, ok: false, message: errorText(e) })); if (/too many/i.test(errorText(e))) break; }
    }
    setPhotos(res); setPhotoBusy(""); input.value = "";
  }

  const bad = results.filter((r) => r.action === "error").length; const good = results.length - bad;
  const label = (r: Result) => r.action === "error" ? <Badge tone="danger">Problem</Badge> : r.action === "create" ? <Badge tone="sky">Will add</Badge> : r.action === "update" ? <Badge>Will update</Badge> : r.action === "created" ? <Badge tone="sage">Added</Badge> : <Badge tone="sage">Updated</Badge>;

  return (
    <>
      <PageHeader back={["/admin/products", "Products"]} title="Import products" text="Add or update many products at once, then add their photos." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="1. Product list (CSV)" actions={<Button size="sm" variant="ghost" onClick={template}><Icon name="download" size={14} />Empty template</Button>}>
          <div className="space-y-3 text-[13px] leading-6 text-ink-2">
            <p>Make your list in Excel or Google Sheets and save it as <b>CSV</b>. The first row holds the column names:</p>
            <p className="rounded-field bg-sand px-3 py-2 font-mono text-xs break-words">{COLS.join(", ")}</p>
            <p>New products need at least <b>sku, name, price</b> and <b>stock</b>. A row whose SKU already exists <b>updates</b> that product (empty cells keep the current value). Nothing is ever deleted.</p>
            <ul className="list-disc space-y-1 pl-5 text-ink-3">
              <li><b className="text-ink-2">category</b>: {(cats.data?.items || []).map((c) => c.name).join(" · ") || "add categories first"}</li>
              <li><b className="text-ink-2">ages</b>: 0-2, 3-5, 6-8, 9+ (several with commas) · <b className="text-ink-2">badge</b>: New, Sale, Best seller, Gift idea or empty</li>
              <li><b className="text-ink-2">top_pick</b> / <b className="text-ink-2">show</b>: yes or no · <b className="text-ink-2">was_price</b>: only if the product really sold for that price</li>
              <li><b className="text-ink-2">features</b> separated by | · <b className="text-ink-2">specs</b> as Label: value separated by | · a new <b className="text-ink-2">brand</b> name is added to Brands</li>
            </ul>
          </div>
          <label className="mt-5 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line-2 px-6 py-8 text-center text-sm text-ink-3 hover:border-ink-4">
            <Icon name="file" size={22} /><span><b className="font-medium text-ink-2">Choose a CSV file</b> (up to 5 MB)</span>
            <input type="file" accept=".csv,text/csv,.txt" className="sr-only" disabled={phase === "checking" || phase === "saving"} onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          {progress && <p className="mt-4 text-sm text-ink-3" aria-live="polite">{progress}</p>}
          {csvErr && <Notice tone="danger" icon="alert" className="mt-4">{csvErr}</Notice>}
          {phase === "checked" && (
            <div className="mt-4 space-y-3">
              <Notice tone={bad ? "honey" : "sage"} icon={bad ? "alert" : "check"}>{good} {good === 1 ? "row is" : "rows are"} ready{bad ? `, ${bad} with problems – fix them in your file and choose it again, or import only the good rows` : ""}. Nothing has been saved yet.</Notice>
              {good > 0 && <Button onClick={() => { const ok = new Set(results.filter((r) => r.action !== "error").map((r) => r.line)); send(rows.filter((r) => ok.has(r._line)), false); }}>Import {good} {good === 1 ? "product" : "products"}</Button>}
            </div>
          )}
          {phase === "done" && !csvErr && (
            <Notice tone="sage" icon="check" className="mt-4">Done: {results.filter((r) => r.action === "created").length} added, {results.filter((r) => r.action === "updated").length} updated{bad ? `, ${bad} skipped` : ""}. Now upload the photos.</Notice>
          )}
          {results.length > 0 && (
            <div className="mt-4 max-h-80 overflow-auto rounded-field border border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-surface text-left text-xs text-ink-3"><tr><th className="px-3 py-2 font-medium">Row</th><th className="px-3 py-2 font-medium">SKU</th><th className="px-3 py-2 font-medium">Result</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {results.map((r) => (
                    <tr key={r.line} className={cn(r.action === "error" && "bg-danger-soft/40")}>
                      <td className="px-3 py-2 tabular-nums text-ink-3">{r.line}</td><td className="px-3 py-2">{r.sku}</td>
                      <td className="px-3 py-2">{label(r)} <span className="ml-1 text-ink-2">{r.action === "error" ? r.message : r.id ? <a className="underline" href={`/admin/products/${r.id}`}>{r.name}</a> : r.name}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="2. Photos named by SKU">
          <div className="space-y-3 text-[13px] leading-6 text-ink-2">
            <p>Import the product list first. Then name each photo after the product&apos;s SKU: <code className="rounded bg-sand px-1">ZK-101.jpg</code> is the main photo, <code className="rounded bg-sand px-1">ZK-101-2.jpg</code>, <code className="rounded bg-sand px-1">ZK-101-3.jpg</code> … the next ones (up to 12 per product). JPG, PNG or WebP.</p>
            <p className="text-ink-3">Use only real photos of these exact products that you own or may use. Files whose name matches no SKU are skipped and listed below.</p>
          </div>
          <label className={cn("mt-5 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line-2 px-6 py-8 text-center text-sm text-ink-3 hover:border-ink-4", photoBusy && "pointer-events-none opacity-60")}>
            <Icon name="image" size={22} /><span><b className="font-medium text-ink-2">Choose photos</b> (several at once)</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={Boolean(photoBusy)} onChange={(e) => uploadPhotos(e.target.files, e.target)} />
          </label>
          {photoBusy && <p className="mt-4 text-sm text-ink-3" aria-live="polite">{photoBusy}</p>}
          {photos && (() => {
            const failed = photos.filter((r) => !r.ok);
            return (
              <div className="mt-4 space-y-3">
                <Notice tone={failed.length ? "honey" : "sage"} icon={failed.length ? "alert" : "check"}>{photos.length - failed.length} of {photos.length} photos added to products.{failed.length ? " Not added:" : ""}</Notice>
                {failed.length > 0 && <ul className="max-h-60 space-y-1 overflow-auto text-sm">{failed.map((r, i) => <li key={i}><b className="font-medium">{r.file}</b> <span className="text-ink-3">– {r.message}</span></li>)}</ul>}
              </div>
            );
          })()}
        </Panel>
      </div>
    </>
  );
}
