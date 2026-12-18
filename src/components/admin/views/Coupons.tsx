"use client";
// Discount codes: percent or fixed amount, minimum order, use limit, start and end dates, on/off.
import { useState, type FormEvent } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { day, rs } from "@/lib/admin/labels";
import { Badge, Button, Notice, SelectField, TextField } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";
import { DataTable, ErrorBox, Loading, Modal, NoAccess, PageHeader, Toggle, type Column } from "../ui";

interface Coupon { id: number; code: string; type: "percent" | "fixed"; value: number; min_order: number; max_uses: number | null; used: number; starts_at: string | null; ends_at: string | null; active: boolean; created_at: string }
type Form = { code: string; type: "percent" | "fixed"; value: string; min_order: string; max_uses: string; starts_at: string; ends_at: string; active: boolean };
const BLANK: Form = { code: "", type: "percent", value: "", min_order: "0", max_uses: "", starts_at: "", ends_at: "", active: true };
// <input type="datetime-local"> wants local time without a zone
const local = (d: string | null) => { if (!d) return ""; const x = new Date(d); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

function state(c: Coupon): [string, "sage" | "neutral" | "honey" | "danger"] {
  const now = Date.now();
  if (!c.active) return ["Off", "neutral"];
  if (c.ends_at && new Date(c.ends_at).getTime() < now) return ["Ended", "neutral"];
  if (c.starts_at && new Date(c.starts_at).getTime() > now) return ["Scheduled", "honey"];
  if (c.max_uses && c.used >= c.max_uses) return ["Used up", "danger"];
  return ["Active", "sage"];
}

export function Coupons() {
  const { can, toast, confirm } = useAdmin();
  const { data, error, loading, reload } = useAdminData<{ items: Coupon[] }>(can("coupons") ? "/coupons" : null);
  const [edit, setEdit] = useState<Coupon | "new" | null>(null);
  const [v, setV] = useState<Form>(BLANK);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  if (!can("coupons")) return <NoAccess />;

  const open = (c: Coupon | "new") => {
    setErr(""); setEdit(c);
    setV(c === "new" ? BLANK : { code: c.code, type: c.type, value: String(c.value), min_order: String(c.min_order || 0), max_uses: c.max_uses ? String(c.max_uses) : "", starts_at: local(c.starts_at), ends_at: local(c.ends_at), active: c.active });
  };
  async function save(e: FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    const body = { ...v, code: v.code.trim().toUpperCase(), value: Number(v.value), min_order: Number(v.min_order) || 0, max_uses: v.max_uses ? Number(v.max_uses) : null,
      starts_at: v.starts_at ? new Date(v.starts_at).toISOString() : null, ends_at: v.ends_at ? new Date(v.ends_at).toISOString() : null };
    try {
      await adminApi("/coupons" + (edit === "new" ? "" : "/" + (edit as Coupon).id), { method: edit === "new" ? "POST" : "PUT", body });
      toast(edit === "new" ? "Discount code created" : "Discount code saved"); setEdit(null); reload();
    } catch (x) { setErr(errorText(x)); }
    setBusy(false);
  }
  async function remove(c: Coupon) {
    if (!(await confirm({ title: `Delete ${c.code}?`, text: c.used ? `It has been used ${c.used} time${c.used === 1 ? "" : "s"}; past orders keep their discount. To stop it without deleting, switch it off instead.` : "Customers will no longer be able to use it.", yes: "Delete", danger: true }))) return;
    try { await adminApi("/coupons/" + c.id, { method: "DELETE" }); toast("Discount code deleted"); reload(); } catch (x) { toast(errorText(x), "error"); }
  }
  async function quickToggle(c: Coupon) {
    try {
      await adminApi("/coupons/" + c.id, { method: "PUT", body: { code: c.code, type: c.type, value: c.value, min_order: c.min_order, max_uses: c.max_uses, starts_at: c.starts_at, ends_at: c.ends_at, active: !c.active } });
      toast(c.active ? `${c.code} switched off` : `${c.code} switched on`); reload();
    } catch (x) { toast(errorText(x), "error"); }
  }

  const cols: Column<Coupon>[] = [
    { key: "code", label: "Code", mobile: "title", render: (c) => <span className="font-mono font-medium">{c.code}</span> },
    { key: "value", label: "Discount", render: (c) => (c.type === "percent" ? `${c.value}% off` : `${rs(c.value)} off`) },
    { key: "min", label: "Min. order", render: (c) => (c.min_order ? rs(c.min_order) : <span className="text-ink-4">—</span>) },
    { key: "used", label: "Used", align: "right", render: (c) => `${c.used}${c.max_uses ? ` / ${c.max_uses}` : ""}` },
    { key: "dates", label: "Valid", render: (c) => <span className="text-ink-2">{c.starts_at || c.ends_at ? `${c.starts_at ? day(c.starts_at) : "now"} – ${c.ends_at ? day(c.ends_at) : "no end"}` : "Always"}</span> },
    { key: "state", label: "Status", render: (c) => { const [l, t] = state(c); return <Badge tone={t}>{l}</Badge>; } },
    { key: "act", label: <span className="sr-only">Actions</span>, align: "right", render: (c) => (
      <span className="inline-flex gap-1">
        <button type="button" onClick={() => quickToggle(c)} className="rounded-field px-2 py-1 text-[13px] text-ink-2 hover:bg-sand">{c.active ? "Switch off" : "Switch on"}</button>
        <button type="button" onClick={() => open(c)} aria-label={`Edit ${c.code}`} className="grid size-8 place-items-center rounded-full hover:bg-sand"><Icon name="edit" size={16} /></button>
        <button type="button" onClick={() => remove(c)} aria-label={`Delete ${c.code}`} className="grid size-8 place-items-center rounded-full text-danger hover:bg-danger-soft"><Icon name="trash" size={16} /></button>
      </span>
    ) },
  ];
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });
  return (
    <>
      <PageHeader title="Discount codes" text="Codes customers can enter at checkout." actions={<Button onClick={() => open("new")}><Icon name="plus" size={16} />New code</Button>} />
      <div className="rounded-card border border-line bg-surface">
        {error && <div className="p-4"><ErrorBox error={error} retry={reload} /></div>}
        {loading && !data && <div className="p-4"><Loading /></div>}
        {data && <DataTable caption="Discount codes" rows={data.items} columns={cols} rowKey={(c) => c.id} empty="No discount codes yet. Create one to run a promotion." />}
      </div>
      <Modal open={edit !== null} onClose={() => setEdit(null)} title={edit === "new" ? "New discount code" : "Edit discount code"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button type="submit" form="cpForm" busy={busy}>Save</Button></>}>
        <form id="cpForm" onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
          <TextField wrap="sm:col-span-2" id="cpCode" label="Code" required maxLength={40} placeholder="EID20" className="font-mono uppercase" value={v.code} onChange={set("code")} hint="3–40 letters, numbers, - or _. Customers type it at checkout." />
          <SelectField id="cpType" label="Type" value={v.type} onChange={set("type")}><option value="percent">Percent off</option><option value="fixed">Fixed amount off (Rs)</option></SelectField>
          <TextField id="cpValue" label={v.type === "percent" ? "Percent (1–90)" : "Amount (Rs)"} type="number" inputMode="numeric" min={1} max={v.type === "percent" ? 90 : undefined} required value={v.value} onChange={set("value")} />
          <TextField id="cpMin" label="Minimum order (Rs)" type="number" inputMode="numeric" min={0} value={v.min_order} onChange={set("min_order")} />
          <TextField id="cpMax" label="Use limit" optional type="number" inputMode="numeric" min={1} placeholder="Unlimited" value={v.max_uses} onChange={set("max_uses")} />
          <TextField id="cpStart" label="Starts" optional type="datetime-local" value={v.starts_at} onChange={set("starts_at")} />
          <TextField id="cpEnd" label="Ends" optional type="datetime-local" value={v.ends_at} onChange={set("ends_at")} />
          <div className="sm:col-span-2"><Toggle label="Active" hint="Switched off codes are kept but cannot be used." checked={v.active} onChange={(a) => setV({ ...v, active: a })} /></div>
          {err && <div className="sm:col-span-2"><Notice tone="danger" icon="alert">{err}</Notice></div>}
        </form>
      </Modal>
    </>
  );
}
