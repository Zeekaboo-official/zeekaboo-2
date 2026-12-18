"use client";
// Store settings (owner only): store details and contact, top bar messages, social links, payments, delivery and
// cities, search engines, home page numbers and videos, low stock warning. Merchant secrets (PayFast keys, SMTP
// password…) are server secrets: they are never sent to this page – it only shows whether each service is set up.
// Home page banners have their own screen (Banners); saving here leaves them as they are.
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { Badge, Button, Notice, TextArea, TextField } from "@/components/ui/primitives";
import { useAdmin } from "../AdminProvider";
import { ErrorBox, Loading, NoAccess, PageHeader, Panel, Toggle } from "../ui";
import { Grid, UploadButton } from "./_shared";

interface Video { title: string; kind: "youtube" | "file"; src: string; poster: string }
interface S {
  storeName: string; tagline: string; whatsapp: string; phone: string; email: string; address: string; mapsQuery: string; hours: string;
  announcements: string[]; social: { instagram: string; facebook: string; tiktok: string; youtube?: string };
  delivery: { karachiFee: number; otherFee: number; freeOver: number; karachiDays: string; otherDays: string }; cities: string[];
  payments: { cod: boolean; bank: boolean; payfast: boolean }; bankAccounts: string; seo: { title: string; description: string };
  lowStockAlert: number; giftWrap?: { enabled: boolean; fee: number }; videos?: Video[]; stats?: { enabled: boolean; hidden: boolean; title: string; items: { value: string; label: string; text: string }[] };
}
interface D { settings: S; payfastConfigured: boolean; payfastMode: string; paymentStatus: Record<string, { label: string; switchedOn: boolean; ready: boolean }>; emailConfigured: boolean; whatsappConfigured: boolean; storage: string }

// The form keeps lists as text (one per line), as the API accepts
type F = Omit<S, "announcements" | "cities" | "videos" | "stats"> & { announcements: string; cities: string; videos: string; stats: NonNullable<S["stats"]> };
const toF = (s: S): F => ({
  ...s, social: { youtube: "", ...s.social }, announcements: (s.announcements || []).join("\n"), cities: (s.cities || []).join("\n"),
  videos: (s.videos || []).map((v) => [v.title, v.kind === "youtube" ? "https://youtu.be/" + v.src : v.src, v.poster].filter((x, i) => x || i < 2).join(" | ")).join("\n"),
  stats: { enabled: false, hidden: false, title: "", ...s.stats, items: [0, 1].map((i) => ({ value: "", label: "", text: "", ...(s.stats?.items?.[i] || {}) })) },
});
const STORAGE: Record<string, string> = { database: "PostgreSQL database", r2: "Cloudflare R2 bucket", local: "Server folder (uploads)" };

const Section = ({ id, title, text, children }: { id: string; title: string; text?: ReactNode; children: ReactNode }) => (
  <section id={id} aria-labelledby={id + "-h"} className="scroll-mt-24 rounded-card border border-line bg-surface">
    <div className="border-b border-line px-5 py-4"><h2 id={id + "-h"} className="font-sans text-[15px] font-semibold tracking-normal">{title}</h2>{text && <p className="mt-0.5 text-[13px] text-ink-3">{text}</p>}</div>
    <div className="space-y-4 p-5">{children}</div>
  </section>
);
const SECTIONS = [["store", "Store & contact"], ["payments", "Payments"], ["delivery", "Delivery"], ["home", "Home page"], ["seo", "Search engines"], ["server", "Server"]];

export function Settings() {
  const { can, toast } = useAdmin();
  const { data, error, loading, reload } = useAdminData<D>(can("settings") ? "/settings" : null);
  const [f, setF] = useState<F | null>(null);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(toF(data.settings)); }, [data]);
  if (!can("settings")) return <NoAccess />;

  const set = <K extends keyof F>(k: K, v: F[K]) => setF((o) => (o ? { ...o, [k]: v } : o));
  async function save(e: FormEvent) {
    e.preventDefault(); if (!f) return; setErr("");
    if (!f.payments.cod && !f.payments.payfast && !(f.payments.bank && f.bankAccounts.trim())) { setErr("Turn on at least one payment method customers can use."); return; }
    setBusy(true);
    const body = {
      storeName: f.storeName, tagline: f.tagline, whatsapp: f.whatsapp, phone: f.phone, email: f.email, address: f.address, mapsQuery: f.mapsQuery, hours: f.hours,
      social: f.social, announcements: f.announcements, stats: f.stats, payments: f.payments, bankAccounts: f.bankAccounts, delivery: f.delivery,
      cities: f.cities, videos: f.videos, seo: f.seo, lowStockAlert: f.lowStockAlert, giftWrap: f.giftWrap,
    };
    try { const r = await adminApi<{ settings: S }>("/settings", { method: "PUT", body }); setF(toF(r.settings)); toast("Settings saved. The shop updates within a few seconds."); }
    catch (x) { setErr(errorText(x)); toast(errorText(x), "error"); }
    setBusy(false);
  }

  return (
    <>
      <PageHeader title="Store settings" text="Only the store owner can change these." />
      {error && <ErrorBox error={error} retry={reload} />}
      {loading && !f ? <Loading rows={10} /> : f && data && (
        <form onSubmit={save} className="grid gap-6 xl:grid-cols-[200px_1fr]">
          <nav aria-label="Settings sections" className="hidden xl:block"><ul className="sticky top-24 space-y-1 text-sm">{SECTIONS.map(([id, l]) => <li key={id}><a href={"#" + id} className="block rounded-field px-3 py-1.5 text-ink-2 hover:bg-sand">{l}</a></li>)}</ul></nav>
          <div className="min-w-0 space-y-6">
            <Section id="store" title="Store & contact" text="Shown in the header, footer and contact page.">
              <Grid>
                <TextField id="s-name" label="Store name" maxLength={60} value={f.storeName} onChange={(e) => set("storeName", e.target.value)} />
                <TextField id="s-tag" label="Tagline" maxLength={80} value={f.tagline} onChange={(e) => set("tagline", e.target.value)} />
                <TextField id="s-wa" label="WhatsApp number" placeholder="0300 1234567" value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)}
                  error={f.whatsapp === "923001234567" ? "This is the example number from the setup data – enter your real WhatsApp Business number." : undefined} />
                <TextField id="s-ph" label="Phone (shown on the site)" maxLength={30} value={f.phone} onChange={(e) => set("phone", e.target.value)} />
                <TextField id="s-em" label="Store email" type="email" maxLength={120} value={f.email} onChange={(e) => set("email", e.target.value)} />
                <TextField id="s-hr" label="Opening hours" maxLength={120} placeholder="Every day 12pm – 11pm" value={f.hours} onChange={(e) => set("hours", e.target.value)} />
              </Grid>
              <TextField id="s-ad" label="Store address" maxLength={200} value={f.address} onChange={(e) => set("address", e.target.value)} />
              <TextField id="s-mq" label="Google Maps search" maxLength={200} hint="What “Get directions” searches for on Google Maps." value={f.mapsQuery} onChange={(e) => set("mapsQuery", e.target.value)} />
              <TextArea id="s-ann" label="Top bar messages (one per line)" rows={4} value={f.announcements} onChange={(e) => set("announcements", e.target.value)} />
              <Grid>
                {(["instagram", "facebook", "tiktok", "youtube"] as const).map((k) => (
                  <TextField key={k} id={"s-" + k} label={k[0].toUpperCase() + k.slice(1) + " link"} optional placeholder="https://…" value={f.social[k] || ""} onChange={(e) => set("social", { ...f.social, [k]: e.target.value })} />
                ))}
              </Grid>
              <p className="text-[13px] text-ink-3">Full links starting with https://. Each link adds its icon to the footer.</p>
            </Section>

            <Section id="payments" title="Payments" text="Which payment methods customers can choose at checkout.">
              {data.payfastConfigured
                ? <Notice tone="sage" icon="check">PayFast is connected in <b>{data.payfastMode === "live" ? "live" : "sandbox (test)"}</b> mode. Its merchant keys are server secrets and are not shown here.</Notice>
                : <Notice tone="honey" icon="info">PayFast is not connected yet, so card and wallet payments show at checkout as “Not available yet”. The merchant ID and secured key are added as server secrets (Cloudflare → Worker → Settings → Variables and Secrets) – see the deployment guide.</Notice>}
              <div className="space-y-4">
                <Toggle checked={f.payments.cod} onChange={(v) => set("payments", { ...f.payments, cod: v })} label="Cash on delivery" />
                <Toggle checked={f.payments.payfast} onChange={(v) => set("payments", { ...f.payments, payfast: v })} label="PayFast: debit / credit card, JazzCash, Easypaisa"
                  hint={data.paymentStatus.payfast && !data.paymentStatus.payfast.ready ? "Switched on but not ready: shown as “Not available yet” until PayFast is connected." : undefined} />
                <Toggle checked={f.payments.bank} onChange={(v) => set("payments", { ...f.payments, bank: v })} label="Bank / wallet transfer" hint="Customers upload a payment screenshot; you confirm it on the order." />
              </div>
              <TextArea id="s-bank" label="Accounts for bank / wallet transfer" rows={4} maxLength={2000} placeholder={"Meezan Bank – Zeekaboo – 0123 4567890123\nIBAN: PK00 MEZN 0000 0000 0000 0000"} value={f.bankAccounts} onChange={(e) => set("bankAccounts", e.target.value)}
                hint="Shown to customers who choose bank transfer. While this is empty, bank transfer is not available." />
            </Section>

            <Section id="giftwrap" title="Gift wrapping">
              <Toggle checked={Boolean(f.giftWrap?.enabled)} onChange={(v) => set("giftWrap", { fee: f.giftWrap?.fee ?? 250, enabled: v })} label="Offer gift wrapping at checkout"
                hint="Only switch this on when your team wraps orders. Customers can add a card message; it shows on the order and in the order email." />
              {f.giftWrap?.enabled && <div className="mt-4 max-w-xs"><TextField id="gw-fee" label="Price (Rs)" type="number" min={0} max={5000} hint="0 = free" value={f.giftWrap.fee} onChange={(e) => set("giftWrap", { enabled: true, fee: Number(e.target.value) })} /></div>}
            </Section>

            <Section id="delivery" title="Delivery">
              <Grid cols={3}>
                <TextField id="d-kf" label="Karachi fee (Rs)" type="number" min={0} value={f.delivery.karachiFee} onChange={(e) => set("delivery", { ...f.delivery, karachiFee: Number(e.target.value) })} />
                <TextField id="d-of" label="Other cities fee (Rs)" type="number" min={0} value={f.delivery.otherFee} onChange={(e) => set("delivery", { ...f.delivery, otherFee: Number(e.target.value) })} />
                <TextField id="d-fo" label="Free delivery over (Rs)" type="number" min={0} hint="0 = never free" value={f.delivery.freeOver} onChange={(e) => set("delivery", { ...f.delivery, freeOver: Number(e.target.value) })} />
              </Grid>
              <Grid>
                <TextField id="d-kd" label="Karachi delivery time" maxLength={40} value={f.delivery.karachiDays} onChange={(e) => set("delivery", { ...f.delivery, karachiDays: e.target.value })} />
                <TextField id="d-od" label="Other cities delivery time" maxLength={40} value={f.delivery.otherDays} onChange={(e) => set("delivery", { ...f.delivery, otherDays: e.target.value })} />
              </Grid>
              <Grid>
                <TextArea id="d-c" label="Cities at checkout (one per line)" rows={6} value={f.cities} onChange={(e) => set("cities", e.target.value)} />
                <TextField id="d-low" label="Low stock warning at" type="number" min={0} hint="Products with this many or fewer left show on the dashboard." value={f.lowStockAlert} onChange={(e) => set("lowStockAlert", Number(e.target.value))} />
              </Grid>
            </Section>

            <Section id="home" title="Home page" text="Banners are edited under Content → Banners.">
              <div className="space-y-3">
                <Toggle checked={f.stats.hidden} onChange={(v) => set("stats", { ...f.stats, hidden: v })} label="Hide the numbers section" />
                <Toggle checked={f.stats.enabled} onChange={(v) => set("stats", { ...f.stats, enabled: v })} label="Use my own figures instead of the counted ones" hint="Only use figures you have checked – customers read them as facts." />
              </div>
              {f.stats.enabled && (
                <div className="space-y-4 rounded-card bg-sand/50 p-4">
                  <TextField id="st-t" label="Heading" optional maxLength={60} value={f.stats.title} onChange={(e) => set("stats", { ...f.stats, title: e.target.value })} />
                  {f.stats.items.map((x, i) => (
                    <Grid cols={3} key={i}>
                      <TextField id={`st-v${i}`} label={`Number ${i + 1}`} maxLength={12} placeholder="2,500+" value={x.value} onChange={(e) => set("stats", { ...f.stats, items: f.stats.items.map((y, j) => (j === i ? { ...y, value: e.target.value } : y)) })} />
                      <TextField id={`st-l${i}`} label="Label" maxLength={40} value={x.label} onChange={(e) => set("stats", { ...f.stats, items: f.stats.items.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)) })} />
                      <TextField id={`st-x${i}`} label="Short text" maxLength={120} value={x.text} onChange={(e) => set("stats", { ...f.stats, items: f.stats.items.map((y, j) => (j === i ? { ...y, text: e.target.value } : y)) })} />
                    </Grid>
                  ))}
                </div>
              )}
              <TextArea id="s-vid" label="Videos (one per line)" rows={4} placeholder="Unboxing our RC truck | https://youtu.be/xxxxxxxxxxx | poster link (optional)" value={f.videos} onChange={(e) => set("videos", e.target.value)}
                hint="Title | YouTube link or https:// link to an .mp4 | poster picture (optional). Only your own videos or ones you may use. Empty = no video row." />
              <div className="flex flex-wrap items-center gap-3">
                <UploadButton<{ url: string }> path="/uploads/banner" label="Upload a poster picture" onError={(m) => toast(m, "error")}
                  onDone={(r) => { const lines = f.videos.replace(/\s+$/, "").split("\n"); lines[lines.length - 1] = lines[lines.length - 1].replace(/\s*\|\s*$/, "") + " | " + r.url; set("videos", lines.join("\n")); toast("Poster added to the last line – save to use it"); }} />
                <span className="text-[13px] text-ink-3">Its link is added to the end of the last line.</span>
              </div>
            </Section>

            <Section id="seo" title="Search engines" text="The home page title and description in Google results.">
              <TextField id="seo-t" label="Page title" maxLength={70} hint={`${f.seo.title.length}/70`} value={f.seo.title} onChange={(e) => set("seo", { ...f.seo, title: e.target.value })} />
              <TextArea id="seo-d" label="Description" rows={3} maxLength={170} hint={`${f.seo.description.length}/170`} value={f.seo.description} onChange={(e) => set("seo", { ...f.seo, description: e.target.value })} />
            </Section>

            <Section id="server" title="Server" text="Set with server secrets, not here.">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="flex items-center justify-between gap-3 rounded-field bg-sand/50 px-4 py-3"><dt>PayFast</dt><dd>{data.payfastConfigured ? <Badge tone="sage">{data.payfastMode}</Badge> : <Badge>Not connected</Badge>}</dd></div>
                <div className="flex items-center justify-between gap-3 rounded-field bg-sand/50 px-4 py-3"><dt>Order emails</dt><dd>{data.emailConfigured ? <Badge tone="sage">On</Badge> : <Badge>Off</Badge>}</dd></div>
                <div className="flex items-center justify-between gap-3 rounded-field bg-sand/50 px-4 py-3"><dt>WhatsApp messages</dt><dd>{data.whatsappConfigured ? <Badge tone="sage">On</Badge> : <Badge>Off</Badge>}</dd></div>
                <div className="flex items-center justify-between gap-3 rounded-field bg-sand/50 px-4 py-3"><dt>Photo storage</dt><dd className="text-ink-2">{STORAGE[data.storage] || data.storage}</dd></div>
              </dl>
            </Section>

            <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-canvas/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-card sm:border">
              {err && <p className="mr-auto text-sm text-danger" role="alert">{err}</p>}
              <Button variant="secondary" onClick={() => data && setF(toF(data.settings))}>Discard changes</Button>
              <Button type="submit" busy={busy}>Save settings</Button>
            </div>
          </div>
        </form>
      )}
    </>
  );
}
