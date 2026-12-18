"use client";
// Home page banners (up to 6, in order). The shop uses banners that have a photo: the first one is the large banner
// at the top of the home page, the second one the offer band further down. Without photos the home page shows its
// own introduction instead. Saved all together (PUT /banners replaces the list in the order shown).
import { useEffect, useState } from "react";
import { adminApi, errorText, useAdminData } from "@/lib/admin/api";
import { Badge, Button, Notice, TextField } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { useAdmin } from "../AdminProvider";
import { ErrorBox, Loading, NoAccess, PageHeader, Panel } from "../ui";
import { Empty, Grid, IconBtn, UploadButton } from "./_shared";

interface Slide { id?: number; theme: string; tag: string; title: string; highlight: string; text: string; button: string; link: string; sticker: string; art: string; image: string }
const NEW: Slide = { theme: "aqua", art: "mascot", tag: "", title: "", highlight: "", text: "", button: "Shop now", link: "/shop", sticker: "", image: "" };

export function Banners() {
  const { can, toast } = useAdmin();
  const { data, error, loading, reload } = useAdminData<{ items: Slide[] }>(can("content") ? "/banners" : null);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [dirty, setDirty] = useState(false); const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) { setSlides(data.items); setDirty(false); } }, [data]);
  if (!can("content")) return <NoAccess />;

  const change = (next: Slide[]) => { setSlides(next); setDirty(true); };
  const set = (i: number, k: keyof Slide, v: string) => change(slides.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const move = (i: number, d: -1 | 1) => { const n = [...slides]; [n[i], n[i + d]] = [n[i + d], n[i]]; change(n); };
  async function save() {
    setBusy(true);
    try { const r = await adminApi<{ items: Slide[] }>("/banners", { method: "PUT", body: { items: slides } }); setSlides(r.items); setDirty(false); toast("Banners saved. The home page updates within a few seconds."); }
    catch (e) { toast(errorText(e), "error"); }
    setBusy(false);
  }
  let photoN = 0;
  return (
    <>
      <PageHeader title="Home page banners" text="The first banner with a photo is the big banner at the top of the home page; the second is the offer band."
        actions={<>
          <Button variant="secondary" disabled={slides.length >= 6} onClick={() => change([...slides, { ...NEW }])}><Icon name="plus" size={16} />Add banner</Button>
          <Button busy={busy} disabled={!dirty} onClick={save}>Save changes</Button>
        </>} />
      {error && <ErrorBox error={error} retry={reload} />}
      {loading && !data ? <Loading /> : (
        <div className="space-y-4">
          {dirty && <Notice tone="honey" icon="info">You have unsaved changes.</Notice>}
          {!slides.length && <Panel pad={false}><Empty icon="image" title="No banners" text="Without a banner photo the home page shows its own introduction with your products.">
            <Button onClick={() => change([{ ...NEW }])}><Icon name="plus" size={16} />Add banner</Button></Empty></Panel>}
          {slides.map((s, i) => {
            const role = s.image ? (++photoN === 1 ? "Top banner" : photoN === 2 ? "Offer band" : "Not shown (only two are used)") : "Not shown (needs a photo)";
            return (
              <Panel key={i} title={<span className="flex flex-wrap items-center gap-2">Banner {i + 1}<Badge tone={s.image && photoN <= 2 ? "sage" : "neutral"}>{role}</Badge></span>}
                actions={<>
                  <IconBtn icon="chevU" label="Move up" disabled={i === 0} onClick={() => move(i, -1)} />
                  <IconBtn icon="chevD" label="Move down" disabled={i === slides.length - 1} onClick={() => move(i, 1)} />
                  <IconBtn icon="trash" label="Remove banner" danger onClick={() => change(slides.filter((_, j) => j !== i))} />
                </>}>
                <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
                  <div>
                    <div className="grid aspect-[16/9] place-items-center overflow-hidden rounded-media border border-line bg-sand">
                      {s.image ? <img src={s.image} alt="" className="size-full object-cover" /> : <Icon name="image" className="text-ink-4" />}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <UploadButton<{ url: string }> path="/banners/image" label={s.image ? "Replace photo" : "Upload photo"} onDone={(r) => { set(i, "image", r.url); toast("Photo uploaded – save to use it"); }} onError={(m) => toast(m, "error")} />
                      {s.image && <Button size="sm" variant="ghost" onClick={() => set(i, "image", "")}>Remove photo</Button>}
                    </div>
                    <p className="mt-2 text-xs text-ink-3">A wide photo (at least 1600 × 900) you own or are licensed to use. Text is written over its left side.</p>
                  </div>
                  <div className="space-y-4">
                    <Grid>
                      <TextField id={`b${i}tag`} label="Small label" optional maxLength={40} value={s.tag} onChange={(e) => set(i, "tag", e.target.value)} />
                      <TextField id={`b${i}t`} label="Heading" maxLength={40} value={s.title} onChange={(e) => set(i, "title", e.target.value)} />
                    </Grid>
                    <Grid>
                      <TextField id={`b${i}h`} label="Heading, second part (in italics)" optional maxLength={40} value={s.highlight} onChange={(e) => set(i, "highlight", e.target.value)} />
                      <TextField id={`b${i}x`} label="Text" optional maxLength={200} value={s.text} onChange={(e) => set(i, "text", e.target.value)} />
                    </Grid>
                    <Grid>
                      <TextField id={`b${i}b`} label="Button" maxLength={30} value={s.button} onChange={(e) => set(i, "button", e.target.value)} />
                      <TextField id={`b${i}l`} label="Button link" maxLength={200} placeholder="/shop" hint="An address in this shop, starting with /" value={s.link} onChange={(e) => set(i, "link", e.target.value)} />
                    </Grid>
                  </div>
                </div>
              </Panel>
            );
          })}
          {slides.length > 0 && <div className="flex justify-end"><Button busy={busy} disabled={!dirty} onClick={save}>Save changes</Button></div>}
        </div>
      )}
    </>
  );
}
