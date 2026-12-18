// Information pages (About, Shipping & delivery, Returns, Privacy, Terms, Contact and any page made in Admin → Pages).
// The text is written in Admin → Pages; blank lines separate paragraphs. Contact also shows the contact details and form.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBoot, getPage } from "@/lib/server-api";
import { seoMetadata, SeoTags } from "@/lib/seo";
import { mapsLink, telHref, waLink } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { Breadcrumbs, ButtonLink } from "@/components/ui/primitives";
import { ContactForm } from "./ContactForm";

const EYEBROW: Record<string, string> = { about: "Our story", shipping: "Help", returns: "Help", privacy: "Legal", terms: "Legal", contact: "Get in touch" };
const HELP = [["Shipping & delivery", "/shipping-delivery"], ["Returns & refunds", "/returns-refunds"], ["Track an order", "/track-order"], ["Contact us", "/contact"]] as const;

export async function infoMetadata(slug: string, path: string): Promise<Metadata> {
  if (!(await getPage(slug))) return { title: { absolute: "Zeekaboo | Page not found" }, robots: { index: false, follow: true } };
  return seoMetadata(path);
}

// A line that starts with "# " or "## " becomes a heading; "- " lines become a list. Everything else is a paragraph.
function Body({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className="prose-zk">
      {blocks.map((b, i) => {
        if (/^#{1,3}\s/.test(b)) return <h2 key={i}>{b.replace(/^#{1,3}\s+/, "")}</h2>;
        const lines = b.split("\n");
        if (lines.every((l) => /^[-•]\s/.test(l.trim()))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{l.trim().replace(/^[-•]\s+/, "")}</li>)}</ul>;
        return <p key={i}>{lines.map((l, j) => <span key={j}>{j > 0 && <br />}{l}</span>)}</p>;
      })}
    </div>
  );
}

export async function InfoPage({ slug, path }: { slug: string; path: string }) {
  const [pg, boot] = await Promise.all([getPage(slug), getBoot()]);
  if (!pg) notFound();
  const S = boot.settings;
  const head = (
    <header className="border-b border-line bg-sand/50">
      <div className="container-page py-10 md:py-14">
        <Breadcrumbs items={[["Home", "/"], [pg.title]]} />
        <p className="eyebrow mt-6 mb-3">{EYEBROW[slug] || "Zeekaboo"}</p>
        <h1 className="max-w-3xl text-[36px] leading-[1.1] md:text-[48px]">{pg.title}</h1>
        {slug === "contact" && <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-3">Questions about a toy, an order or a gift? Call, WhatsApp or email us, or send a message below.</p>}
      </div>
    </header>
  );

  if (slug === "contact") {
    const waShow = S.whatsapp ? "+" + S.whatsapp.replace(/^(\d{2})(\d{3})(\d+)$/, "$1 $2 $3") : "";
    const rows: { icon: string; title: string; body: React.ReactNode }[] = [];
    if (S.phone) rows.push({ icon: "phone", title: "Call us", body: <><a className="font-medium hover:underline" href={telHref(S.phone)}>{S.phone}</a>{S.hours && <p className="text-ink-3">{S.hours}</p>}</> });
    if (S.whatsapp) rows.push({ icon: "wa", title: "WhatsApp", body: <><a className="font-medium hover:underline" href={waLink(S.whatsapp, "Hi Zeekaboo! I have a question.")} target="_blank" rel="noopener">{waShow}</a><p className="text-ink-3">Questions and gift ideas.</p></> });
    if (S.email) rows.push({ icon: "mail", title: "Email", body: <><a className="font-medium break-all hover:underline" href={"mailto:" + S.email}>{S.email}</a><p className="text-ink-3">We reply as soon as we can.</p></> });
    if (S.address) rows.push({ icon: "pin", title: "Visit our store", body: <><p>{S.address}</p>{S.hours && <p className="text-ink-3">Open: {S.hours}</p>}<a className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium underline decoration-line-2 underline-offset-4 hover:decoration-ink" href={mapsLink(S.mapsQuery || S.address)} target="_blank" rel="noopener">Get directions<Icon name="external" size={14} /></a></> });
    return (
      <>
        <SeoTags path={path} />
        {head}
        <div className="container-page grid gap-10 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16">
          <div>
            <ul className="divide-y divide-line border-y border-line">
              {rows.map((r) => (
                <li key={r.title} className="flex gap-4 py-5 text-[15px] leading-6">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sand text-ink-2"><Icon name={r.icon} size={18} /></span>
                  <div className="min-w-0"><h2 className="mb-0.5 font-sans text-sm font-semibold tracking-normal">{r.title}</h2>{r.body}</div>
                </li>
              ))}
            </ul>
            {pg.body.trim() && <div className="mt-8"><Body text={pg.body} /></div>}
          </div>
          <ContactForm />
        </div>
      </>
    );
  }

  return (
    <>
      <SeoTags path={path} />
      {head}
      <div className="container-page grid gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-20">
        <article className="max-w-[68ch]"><Body text={pg.body} /></article>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-card border border-line bg-surface p-6">
            <h2 className="font-sans text-sm font-semibold tracking-normal">Need a hand?</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {HELP.map(([l, h]) => <li key={h}><a className="text-ink-2 hover:text-ink hover:underline" href={h}>{l}</a></li>)}
            </ul>
            {S.whatsapp && <ButtonLink variant="secondary" size="sm" className="mt-5 w-full" href={waLink(S.whatsapp, "Hi Zeekaboo! I have a question.")} target="_blank" rel="noopener"><Icon name="wa" size={16} />WhatsApp us</ButtonLink>}
          </div>
        </aside>
      </div>
    </>
  );
}
