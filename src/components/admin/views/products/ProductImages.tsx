"use client";
// Photos of a saved product: add several at once, put them in order (the first is the main photo), describe each one
// for screen readers (and keep the credit line of openly licensed photos), replace one file, or delete a photo.
// Only photos the shop owner uploads are shown: nothing is filled in automatically.
import { useRef, useState } from "react";
import { adminApi, errorText } from "@/lib/admin/api";
import { Badge, Button, cn, fieldClass } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../../AdminProvider";
import { Modal, Panel } from "../../ui";
import type { AdminImage } from "./shared";

const MAX = 12;
const TYPES = "image/jpeg,image/png,image/webp";

export function ProductImages({ productId, name, images, onChange }: { productId: number; name: string; images: AdminImage[]; onChange(next: AdminImage[]): void }) {
  const { toast, confirm } = useAdmin();
  const [busy, setBusy] = useState("");
  const [edit, setEdit] = useState<AdminImage | null>(null);
  const [alt, setAlt] = useState(""); const [credit, setCredit] = useState("");
  const addRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceId = useRef<number | null>(null);

  async function add(files: FileList | null) {
    if (!files || !files.length) return;
    const list = [...files].slice(0, MAX - images.length);
    if (!list.length) { toast(`A product can have up to ${MAX} photos.`, "error"); return; }
    setBusy("add");
    const added: AdminImage[] = [];
    try {
      // the server takes up to 8 files per request
      for (let i = 0; i < list.length; i += 8) {
        const fd = new FormData(); list.slice(i, i + 8).forEach((f) => fd.append("images", f));
        const r = await adminApi<{ images: AdminImage[] }>(`/products/${productId}/images`, { method: "POST", body: fd });
        added.push(...r.images);
      }
      toast(`${added.length} photo${added.length === 1 ? "" : "s"} added`);
    } catch (e) { toast(errorText(e), "error"); }
    if (added.length) onChange([...images, ...added]);
    setBusy(""); if (addRef.current) addRef.current.value = "";
  }

  async function saveOrder(next: AdminImage[]) {
    const before = images; onChange(next);
    try { await adminApi(`/products/${productId}/images/order`, { method: "PUT", body: { ids: next.map((i) => i.id) } }); }
    catch (e) { onChange(before); toast(errorText(e), "error"); }
  }
  const move = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= images.length) return; const n = [...images]; [n[i], n[j]] = [n[j], n[i]]; saveOrder(n); };
  const makeMain = (i: number) => { const n = [...images]; const [x] = n.splice(i, 1); saveOrder([x, ...n]); toast("Main photo changed"); };

  async function replace(files: FileList | null) {
    const id = replaceId.current; const f = files?.[0];
    if (!id || !f) return;
    setBusy("replace-" + id);
    try {
      const fd = new FormData(); fd.append("image", f);
      const r = await adminApi<{ image: { id: number; small: string; large: string } }>(`/products/${productId}/images/${id}`, { method: "PUT", body: fd });
      onChange(images.map((x) => (x.id === id ? { ...x, small: r.image.small, large: r.image.large } : x)));
      toast("Photo replaced");
    } catch (e) { toast(errorText(e), "error"); }
    setBusy(""); if (replaceRef.current) replaceRef.current.value = "";
  }
  async function remove(img: AdminImage) {
    if (!(await confirm({ title: "Delete this photo?", text: "The file is removed from storage. This cannot be undone.", yes: "Delete photo", danger: true }))) return;
    setBusy("del-" + img.id);
    try { await adminApi(`/products/${productId}/images/${img.id}`, { method: "DELETE" }); onChange(images.filter((x) => x.id !== img.id)); toast("Photo deleted"); }
    catch (e) { toast(errorText(e), "error"); }
    setBusy("");
  }
  async function saveText() {
    if (!edit) return;
    setBusy("text");
    try {
      await adminApi(`/products/${productId}/images/${edit.id}`, { method: "PATCH", body: { alt: alt.trim(), credit: credit.trim() } });
      onChange(images.map((x) => (x.id === edit.id ? { ...x, alt: alt.trim(), credit: credit.trim() } : x)));
      setEdit(null); toast("Photo description saved");
    } catch (e) { toast(errorText(e), "error"); }
    setBusy("");
  }

  return (
    <Panel title={`Photos (${images.length}/${MAX})`} actions={
      <Button size="sm" variant="secondary" busy={busy === "add"} disabled={images.length >= MAX} onClick={() => addRef.current?.click()}><Icon name="upload" size={14} />Add photos</Button>
    }>
      <input ref={addRef} type="file" accept={TYPES} multiple className="sr-only" tabIndex={-1} aria-label="Add photos" onChange={(e) => add(e.target.files)} />
      <input ref={replaceRef} type="file" accept={TYPES} className="sr-only" tabIndex={-1} aria-label="Replace photo" onChange={(e) => replace(e.target.files)} />
      {!images.length ? (
        <button type="button" onClick={() => addRef.current?.click()} className="flex w-full flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line-2 px-6 py-10 text-center text-sm text-ink-3 hover:border-ink-4 hover:text-ink-2">
          <Icon name="image" size={24} />
          <span><b className="font-medium text-ink-2">No photos yet.</b> Add real photos of this product (JPG, PNG or WebP). The first photo is the main one.</span>
          <span className="text-xs">Until then the shop shows a plain drawing marked “Photo coming soon”.</span>
        </button>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {images.map((img, i) => (
            <li key={img.id} className={cn("group overflow-hidden rounded-media border bg-surface", i === 0 ? "border-ink" : "border-line")}>
              <div className="relative aspect-square bg-sand">
                <img src={img.small} alt={img.alt || `${name} – photo ${i + 1}`} className="size-full object-cover" loading="lazy" />
                {i === 0 && <span className="absolute left-2 top-2"><Badge tone="ink">Main</Badge></span>}
                {!img.alt && <span className="absolute right-2 top-2"><Badge tone="honey">No description</Badge></span>}
              </div>
              <div className="flex flex-wrap items-center gap-0.5 p-1.5">
                <IconBtn label="Move earlier" icon="chevL" disabled={i === 0} onClick={() => move(i, -1)} />
                <IconBtn label="Move later" icon="chevR" disabled={i === images.length - 1} onClick={() => move(i, 1)} />
                {i > 0 && <IconBtn label="Make main photo" icon="star" onClick={() => makeMain(i)} />}
                <IconBtn label="Describe photo" icon="edit" onClick={() => { setEdit(img); setAlt(img.alt || ""); setCredit(img.credit || ""); }} />
                <IconBtn label="Replace file" icon="refresh" disabled={busy === "replace-" + img.id} onClick={() => { replaceId.current = img.id; replaceRef.current?.click(); }} />
                <IconBtn label="Delete photo" icon="trash" danger disabled={busy === "del-" + img.id} onClick={() => remove(img)} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-ink-3">Square photos of at least 1200 px look best. Photos are resized and converted to WebP automatically. Use only photos you own or may use.</p>

      <Modal open={edit !== null} onClose={() => setEdit(null)} title="Describe this photo"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button busy={busy === "text"} onClick={saveText}>Save</Button></>}>
        {edit && <img src={edit.small} alt="" className="mb-4 aspect-square w-32 rounded-media object-cover" />}
        <label className="block text-sm"><span className="mb-1.5 block font-medium text-ink-2">Description (alt text)</span>
          <input className={fieldClass} maxLength={200} value={alt} onChange={(e) => setAlt(e.target.value)} placeholder={`e.g. ${name}, front view`} />
          <span className="mt-1.5 block text-[13px] text-ink-3">Read aloud by screen readers and used by search engines.</span></label>
        <label className="mt-4 block text-sm"><span className="mb-1.5 block font-medium text-ink-2">Credit <span className="font-normal text-ink-3">(optional)</span></span>
          <input className={fieldClass} maxLength={400} value={credit} onChange={(e) => setCredit(e.target.value)} placeholder="Photographer and licence, for openly licensed photos" /></label>
      </Modal>
    </Panel>
  );
}

function IconBtn({ label, icon, onClick, disabled, danger }: { label: string; icon: string; onClick(): void; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className={cn("grid size-8 place-items-center rounded-full transition-colors hover:bg-sand disabled:pointer-events-none disabled:opacity-30", danger ? "text-danger" : "text-ink-2")}>
      <Icon name={icon} size={15} />
    </button>
  );
}
