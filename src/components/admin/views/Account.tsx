"use client";
// My account: own name and email, and password change (current password needed, new one at least 10 characters).
import { useState, type FormEvent } from "react";
import { adminApi, errorText } from "@/lib/admin/api";
import { ROLE } from "@/lib/admin/labels";
import { Badge, Button, Notice, TextField } from "@/components/ui/primitives";
import { useAdmin } from "../AdminProvider";
import { PageHeader, Panel } from "../ui";

export function Account() {
  const { me, toast } = useAdmin();
  const [name, setName] = useState(me.name); const [email, setEmail] = useState(me.email);
  const [pErr, setPErr] = useState(""); const [pBusy, setPBusy] = useState(false);
  const [cur, setCur] = useState(""); const [nw, setNw] = useState(""); const [nw2, setNw2] = useState("");
  const [wErr, setWErr] = useState(""); const [wBusy, setWBusy] = useState(false);
  async function profile(e: FormEvent) {
    e.preventDefault(); setPErr(""); setPBusy(true);
    try { await adminApi("/profile", { method: "PUT", body: { name, email } }); toast("Details saved"); } catch (x) { setPErr(errorText(x)); }
    setPBusy(false);
  }
  async function password(e: FormEvent) {
    e.preventDefault(); setWErr("");
    if (nw.length < 10) return setWErr("New password must be at least 10 characters.");
    if (nw !== nw2) return setWErr("The two new passwords are not the same.");
    setWBusy(true);
    try { await adminApi("/password", { method: "POST", body: { current: cur, next: nw } }); setCur(""); setNw(""); setNw2(""); toast("Password changed"); } catch (x) { setWErr(errorText(x)); }
    setWBusy(false);
  }
  return (
    <>
      <PageHeader title="My account" text={<span className="inline-flex items-center gap-2">Your role: <Badge tone="ink">{ROLE[me.role] || me.role}</Badge></span>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Your details">
          <form onSubmit={profile} className="space-y-4">
            <TextField id="ac-n" label="Name" required maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            <TextField id="ac-e" label="Email (used to log in)" type="email" required maxLength={160} autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            {pErr && <Notice tone="danger" icon="alert">{pErr}</Notice>}
            <Button type="submit" busy={pBusy}>Save details</Button>
          </form>
        </Panel>
        <Panel title="Change password">
          <form onSubmit={password} className="space-y-4">
            <TextField id="ac-c" label="Current password" type="password" required autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} />
            <TextField id="ac-p" label="New password" type="password" required minLength={10} autoComplete="new-password" hint="At least 10 characters." value={nw} onChange={(e) => setNw(e.target.value)} />
            <TextField id="ac-p2" label="New password again" type="password" required autoComplete="new-password" value={nw2} onChange={(e) => setNw2(e.target.value)} />
            {wErr && <Notice tone="danger" icon="alert">{wErr}</Notice>}
            <Button type="submit" busy={wBusy}>Change password</Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
