// Footer: newsletter, link columns, store details (from Admin → Settings), social links, payment note, copyright.
import type { Boot } from "@/lib/types";
import { SITE } from "@/lib/site";
import { telHref } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { BrandIcon, Logo } from "@/components/ui/Logo";
import { Newsletter } from "./Newsletter";

const SOCIAL: [key: "facebook" | "instagram" | "tiktok" | "youtube", label: string, icon: string][] = [
  ["instagram", "Instagram", "ig"], ["facebook", "Facebook", "fb"], ["tiktok", "TikTok", "tt"], ["youtube", "YouTube", "yt"],
];

const Col = ({ title, links }: { title: string; links: { href: string; label: string }[] }) => (
  <div>
    <h2 className="mb-4 font-sans text-xs font-bold uppercase tracking-[0.16em] text-sun">{title}</h2>
    <ul className="space-y-2.5">{links.map((l) => <li key={l.href}><a href={l.href} className="text-[15px] text-white/80 transition-colors hover:text-white">{l.label}</a></li>)}</ul>
  </div>
);

export function Footer({ boot }: { boot: Boot }) {
  const S = boot.settings;
  const social = SOCIAL.filter(([k]) => S.social && S.social[k]);
  return (
    <footer className="mt-24">
      <div className="container-page relative z-10 -mb-24">
        <div className="relative overflow-hidden rounded-[32px] bg-coral px-6 py-10 sm:px-12 sm:py-12">
          <span aria-hidden="true" className="blob absolute -right-16 -top-20 size-72 bg-sun/70" />
          <span aria-hidden="true" className="blob absolute -bottom-24 left-1/3 size-56 bg-[#FF8A78]" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_1.1fr]">
            <div className="flex items-start gap-5">
              <BrandIcon className="hidden size-20 shrink-0 -rotate-6 sm:block" bg="#141A3A" edge="#FFC93C" sclera="#FFF8EF" />
              <div>
                <h2 className="text-[30px] text-ink sm:text-[38px]">{SITE.newsletter.title}</h2>
                <p className="mt-2 max-w-md text-[15px] font-medium text-ink/80">{SITE.newsletter.text}</p>
              </div>
            </div>
            <Newsletter button={SITE.newsletter.button} tone="coral" />
          </div>
        </div>
      </div>
      <div className="bg-ink pt-24 text-white">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <Logo tone="dark" className="h-9" />
          <p className="mt-4 text-sm leading-6 text-white/70">{S.tagline || "Thoughtfully chosen toys for every age."} Delivered across Pakistan from Karachi.</p>
          <ul className="mt-5 space-y-2 text-sm text-white/80">
            {S.address && <li className="flex gap-2.5"><Icon name="pin" size={17} className="mt-0.5 shrink-0 text-white/50" />{S.address}</li>}
            {S.hours && <li className="flex gap-2.5"><Icon name="clock" size={17} className="mt-0.5 shrink-0 text-white/50" />{S.hours}</li>}
            {S.phone && <li><a href={telHref(S.phone)} className="flex gap-2.5 hover:text-white"><Icon name="phone" size={17} className="mt-0.5 shrink-0 text-white/50" />{S.phone}</a></li>}
            {S.email && <li><a href={`mailto:${S.email}`} className="flex gap-2.5 hover:text-white"><Icon name="mail" size={17} className="mt-0.5 shrink-0 text-white/50" />{S.email}</a></li>}
          </ul>
          {social.length > 0 && (
            <div className="mt-6 flex gap-2">{social.map(([k, label, icon]) => <a key={k} href={S.social[k]} target="_blank" rel="noopener" aria-label={label} title={label} className="grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-cobalt"><Icon name={icon} size={17} /></a>)}</div>
          )}
        </div>
        <Col title="Shop" links={SITE.footer.shop} />
        <Col title="Help" links={SITE.footer.help} />
        <Col title="Zeekaboo" links={SITE.footer.company} />
      </div>
      <div className="container-page flex flex-col gap-3 border-t border-white/10 py-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} {S.storeName || "Zeekaboo"}. All rights reserved.</p>
        <p className="flex items-center gap-2"><Icon name="lock" size={14} />Secure checkout · Cash on delivery · Delivery across Pakistan</p>
      </div>
      </div>
    </footer>
  );
}
