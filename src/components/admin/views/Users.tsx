"use client";
// Admin users (owner only): who can log in to this portal and with which role. Roles are enforced by the server
// (backend/middleware/permissions.js); this screen only changes them.
import { useState, type FormEvent } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { ROLE, ago } from "@/lib/admin/labels";
import { Badge, Button, Notice, SelectField, TextField } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";
import { DataTable, ErrorBox, Loading, Modal, NoAccess, PageHeader, Panel, Select, type Column } from "../ui";
import { Grid } from "./_shared";

interface A { id: number; email: string; name: string; role: string; active: boolean; last_login_at: string | null; created_at: string }
const ROLE_TEXT: Record<string, string> = {
  owner: "Everything, including store settings, payment set-up and admin users.",
  manager: "Everything except store settings and admin users: orders, refunds, payments, products, discounts, content and the audit log.",
  staff: "Day-to-day work: orders, products, stock, categories, brands, customers, reviews and messages. No payments, refunds, discounts or settings.",
};

export function Users() {
  const { can, me, toast, confirm } = useAdmin();
  const { data, error, loading, reload } = useAdminData<{ items: A[] }>(can("users") ? "/users" : null);
  const [adding, setAdding] = useState(false);
  const [pw, setPw] = useState<A | null>(null);
  if (!can("users")) return <NoAccess />;

  async function patch(a: A, body: { role?: string; active?: boolean }, done: string) {
    if (body.active === false && !(await confirm({ title: `Switch off ${a.name}?`, text: "They will not be able to log in until switched on again.", yes: "Switch off", danger: true }))) return;
    try { await adminApi(`/users/${a.id}`, { method: "PATCH", body }); toast(done); reload(); } catch (e) { toast(errorText(e), "error"); }
  }
  const cols: Column<A>[] = [
    { key: "who", label: "Admin", mobile: "title", render: (a) => <span><span className="block font-medium">{a.name}{a.id === me.id && <span className="ml-1.5 text-xs font-normal text-ink-3">(you)</span>}</span><span className="block text-xs text-ink-3">{a.email}</span></span> },
    { key: "role", label: "Role", render: (a) => a.id === me.id ? <Badge tone="ink">{ROLE[a.role] || a.role}</Badge> : (
      <Select label={`Role of ${a.name}`} value={a.role} onChange={(v) => patch(a, { role: v }, "Role changed")} className="w-36">{Object.entries(ROLE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>) },
    { key: "state", label: "Status", render: (a) => (a.active ? <Badge tone="sage">Active</Badge> : <Badge>Switched off</Badge>) },
    { key: "last", label: "Last log-in", render: (a) => (a.last_login_at ? ago(a.last_login_at) : "Never") },
    { key: "acts", label: <span className="sr-only">Actions</span>, align: "right", render: (a) => a.id === me.id ? <a href="/admin/account" className="text-sm underline">My account</a> : (
      <span className="inline-flex gap-2">
        <Button size="sm" variant="ghost" onClick={() => setPw(a)}>Set password</Button>
        <Button size="sm" variant="secondary" onClick={() => patch(a, { active: !a.active }, a.active ? "Admin switched off" : "Admin switched on")}>{a.active ? "Switch off" : "Switch on"}</Button>
      </span>) },
  ];
  return (
    <>
      <PageHeader title="Admin users" text="People who can log in to this portal." actions={<Button onClick={() => setAdding(true)}><Icon name="plus" size={16} />Add admin</Button>} />
      {error && <ErrorBox error={error} retry={reload} />}
      {loading && !data ? <Loading /> : data && <Panel pad={false}><DataTable rows={data.items} columns={cols} rowKey={(a) => a.id} caption="Admin users" /></Panel>}
      <Panel title="What each role can do" className="mt-6">
        <dl className="grid gap-4 md:grid-cols-3">{Object.entries(ROLE_TEXT).map(([k, t]) => <div key={k}><dt className="font-medium">{ROLE[k]}</dt><dd className="mt-1 text-sm text-ink-3">{t}</dd></div>)}</dl>
        <p className="mt-4 text-[13px] text-ink-3">There must always be at least one active owner. Every change made in the portal is recorded in the audit log.</p>
      </Panel>
      {adding && <AddAdmin onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
      {pw && <SetPassword a={pw} onClose={() => setPw(null)} />}
    </>
  );
}

function AddAdmin({ onClose, onSaved }: { onClose(): void; onSaved(): void }) {
  const { toast } = useAdmin();
  const [v, setV] = useState({ name: "", email: "", password: "", role: "staff" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function save(e?: FormEvent) {
    e?.preventDefault(); setErr("");
    if (v.password.length < 10) return setErr("Password must be at least 10 characters.");
    setBusy(true);
    try { await adminApi("/users", { method: "POST", body: v }); toast("Admin added"); onSaved(); } catch (x) { setErr(errorText(x)); setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title="Add an admin" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button busy={busy} onClick={() => save()}>Add admin</Button></>}>
      <form onSubmit={save} className="space-y-4">
        <Grid>
          <TextField id="nu-n" label="Name" required maxLength={80} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
          <TextField id="nu-e" label="Email" type="email" required maxLength={160} autoComplete="off" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
        </Grid>
        <TextField id="nu-p" label="Password" type="password" required minLength={10} autoComplete="new-password" hint="At least 10 characters. Share it privately; they can change it in My account." value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
        <SelectField id="nu-r" label="Role" value={v.role} onChange={(e) => setV({ ...v, role: e.target.value })} hint={ROLE_TEXT[v.role]}>{Object.entries(ROLE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</SelectField>
        {err && <Notice tone="danger" icon="alert">{err}</Notice>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

function SetPassword({ a, onClose }: { a: A; onClose(): void }) {
  const { toast } = useAdmin();
  const [p, setP] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function save(e?: FormEvent) {
    e?.preventDefault(); setErr("");
    if (p.length < 10) return setErr("Password must be at least 10 characters.");
    setBusy(true);
    try { await adminApi(`/users/${a.id}`, { method: "PATCH", body: { password: p } }); toast(`New password set for ${a.name}`); onClose(); } catch (x) { setErr(errorText(x)); setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={`New password for ${a.name}`} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button busy={busy} onClick={() => save()}>Set password</Button></>}>
      <form onSubmit={save} className="space-y-4">
        <TextField id="sp-p" label="New password" type="password" minLength={10} autoComplete="new-password" hint="At least 10 characters." value={p} onChange={(e) => setP(e.target.value)} />
        {err && <Notice tone="danger" icon="alert">{err}</Notice>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
