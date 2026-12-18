// The product card used in every list (home, shop, category, brand, search, wishlist, related…).
import type { Product } from "@/lib/types";
import { ageText, percentOff } from "@/lib/format";
import { url } from "@/lib/addresses";
import { Badge, Price, Stars, cn } from "@/components/ui/primitives";
import { ProductImage } from "./ProductImage";
import { QuickAdd } from "./QuickAdd";
import { WishButton } from "./WishButton";

export function ProductCard({ p, eager = false, className }: { p: Product; eager?: boolean; className?: string }) {
  const img = p.images?.[0]; const img2 = p.images?.[1];
  const off = percentOff(p);
  const href = url.product(p.slug);
  const out = p.stock <= 0;
  const v = p.variants;
  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative aspect-square overflow-hidden rounded-media bg-sand">
        <a href={href} tabIndex={-1} aria-hidden="true" className="block size-full">
          <ProductImage image={img} alt={p.name} artName={p.art} eager={eager} label={false}
            imgClassName="transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:scale-[1.03]" />
          {img2 && <img src={img2.small} alt="" loading="lazy" decoding="async" width={600} height={600} className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
        </a>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {out ? <Badge tone="neutral">Sold out</Badge> : off > 0 ? <Badge tone="berry">−{off}%</Badge> : p.badge === "New" ? <Badge tone="ink">New</Badge> : null}
        </div>
        <WishButton p={p} className="absolute right-2.5 top-2.5 z-10 grid size-9 place-items-center rounded-full bg-surface/90 text-ink shadow-lift backdrop-blur transition-opacity hover:text-berry lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 aria-pressed:opacity-100 lg:aria-pressed:opacity-100 aria-pressed:text-berry" />
        {!out && <QuickAdd p={p} className="absolute inset-x-2.5 bottom-2.5 lg:translate-y-2 lg:opacity-0 lg:transition-all lg:duration-200 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:group-focus-within:translate-y-0 lg:group-focus-within:opacity-100" />}
      </div>
      <div className="flex flex-1 flex-col pt-3.5">
        <p className="truncate text-2xs font-medium uppercase tracking-[0.12em] text-ink-3">
          {p.brand ? p.brand.name : p.subcategory ? p.subcategory.name : p.category ? p.category.name : "\u00a0"}
        </p>
        <h3 className="mt-1.5 font-sans text-[15px] font-normal leading-snug tracking-normal text-ink">
          <a href={href} className="line-clamp-2 after:absolute after:inset-0 after:content-[''] hover:underline hover:decoration-line-2 hover:underline-offset-4">{p.name}</a>
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-3">
          {p.rating && p.rating.count > 0 && <span className="flex items-center gap-1"><Stars value={p.rating.average} size={12} /><span>({p.rating.count})</span></span>}
          {p.ages?.length > 0 && <span>{ageText(p.ages)}</span>}
        </div>
        <Price className="mt-2" price={v ? v.min : p.price} compare_at={v ? null : p.compare_at} from={Boolean(v && v.min !== v.max)} />
      </div>
    </article>
  );
}

export function ProductGrid({ items, eagerCount = 0, className }: { items: Product[]; eagerCount?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4", className)}>
      {items.map((p, i) => <ProductCard key={p.id} p={p} eager={i < eagerCount} />)}
    </div>
  );
}
