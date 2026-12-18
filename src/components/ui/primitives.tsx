// Design-system building blocks used across the shop and the admin portal: buttons, form fields, badges, price, stars,
// breadcrumbs, section headings, notices, empty states and skeletons. Styles come only from the tokens in globals.css.
import type { ReactNode, Ref, ButtonHTMLAttributes, AnchorHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { onSale, percentOff, rs } from "@/lib/format";
import { Icon } from "./Icon";

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ---------- Buttons ----------
export type ButtonVariant = "primary" | "secondary" | "ghost" | "accent" | "danger" | "link";
export type ButtonSize = "sm" | "md" | "lg";
const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-cobalt text-white shadow-brand hover:bg-cobalt-deep hover:-translate-y-px active:translate-y-0 disabled:bg-ink-4 disabled:shadow-none",
  secondary: "bg-surface text-ink border-2 border-ink/10 hover:border-cobalt hover:text-cobalt disabled:text-ink-4 disabled:border-line",
  ghost: "text-ink hover:bg-ink/5 disabled:text-ink-4",
  accent: "bg-coral text-ink hover:bg-[#ff806e] hover:-translate-y-px disabled:bg-ink-4",
  danger: "bg-surface text-danger border border-[#f1c3bd] hover:bg-danger-soft",
  link: "text-cobalt underline underline-offset-4 decoration-cobalt/30 hover:decoration-cobalt px-0! h-auto!",
};
const SIZE: Record<ButtonSize, string> = { sm: "h-9 px-4 text-[13px] gap-1.5", md: "h-11 px-6 text-sm gap-2", lg: "h-[52px] px-8 text-[15px] gap-2.5" };
export const buttonClass = (variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string) =>
  cn("inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap transition-all duration-200 select-none", VARIANT[variant], SIZE[size], extra);

export function Button({ variant = "primary", size = "md", className, busy, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize; busy?: boolean }) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || busy} aria-busy={busy || undefined} className={buttonClass(variant, size, className)}>
      {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />}
      {children}
    </button>
  );
}
export function ButtonLink({ variant = "primary", size = "md", className, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <a {...rest} className={buttonClass(variant, size, className)} />;
}
export function IconButton({ label, icon, className, size = 20, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: string; size?: number }) {
  return (
    <button type="button" aria-label={label} title={label} {...rest} className={cn("inline-grid size-10 place-items-center rounded-full text-ink hover:bg-ink/5 transition-colors", className)}>
      <Icon name={icon} size={size} />
    </button>
  );
}

// ---------- Form fields ----------
export const fieldClass = "block w-full h-11 rounded-field border border-line-2 bg-surface px-3.5 text-[15px] text-ink placeholder:text-ink-4 transition-colors hover:border-ink-4 focus:border-cobalt focus:outline-none focus:ring-4 focus:ring-cobalt/15 aria-[invalid=true]:border-danger disabled:bg-sand disabled:text-ink-3";
export function Label({ htmlFor, children, optional }: { htmlFor: string; children: ReactNode; optional?: boolean }) {
  return <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-ink-2">{children}{optional && <span className="font-normal text-ink-3"> (optional)</span>}</label>;
}
type Extra = { label: ReactNode; hint?: ReactNode; error?: string; optional?: boolean; wrap?: string };
const Help = ({ id, hint, error }: { id: string; hint?: ReactNode; error?: string }) => (
  <>{error ? <p id={id + "-err"} className="mt-1.5 text-[13px] text-danger" role="alert">{error}</p> : hint ? <p id={id + "-hint"} className="mt-1.5 text-[13px] text-ink-3">{hint}</p> : null}</>
);
const described = (id: string, hint?: ReactNode, error?: string) => (error ? id + "-err" : hint ? id + "-hint" : undefined);
export function TextField({ id, label, hint, error, optional, wrap, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & Extra & { id: string; ref?: Ref<HTMLInputElement> }) {
  return (
    <div className={wrap}>
      <Label htmlFor={id} optional={optional}>{label}</Label>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={described(id, hint, error)} {...rest} className={cn(fieldClass, className)} />
      <Help id={id} hint={hint} error={error} />
    </div>
  );
}
export function SelectField({ id, label, hint, error, optional, wrap, className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & Extra & { id: string }) {
  return (
    <div className={wrap}>
      <Label htmlFor={id} optional={optional}>{label}</Label>
      <div className="relative">
        <select id={id} aria-invalid={error ? true : undefined} aria-describedby={described(id, hint, error)} {...rest} className={cn(fieldClass, "appearance-none pr-10", className)}>{children}</select>
        <Icon name="chevD" size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
      </div>
      <Help id={id} hint={hint} error={error} />
    </div>
  );
}
export function TextArea({ id, label, hint, error, optional, wrap, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & Extra & { id: string }) {
  return (
    <div className={wrap}>
      <Label htmlFor={id} optional={optional}>{label}</Label>
      <textarea id={id} aria-invalid={error ? true : undefined} aria-describedby={described(id, hint, error)} {...rest} className={cn(fieldClass, "h-auto min-h-28 py-3 leading-6", className)} />
      <Help id={id} hint={hint} error={error} />
    </div>
  );
}
export function Checkbox({ label, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 text-sm text-ink-2", className)}>
      <input type="checkbox" {...rest} className="mt-0.5 size-[18px] shrink-0 cursor-pointer rounded-[4px] border-line-2 accent-cobalt" />
      <span>{label}</span>
    </label>
  );
}

// ---------- Small display pieces ----------
export type Tone = "neutral" | "berry" | "sage" | "honey" | "danger" | "ink" | "sky";
const TONE: Record<Tone, string> = {
  neutral: "bg-sand text-ink-2", berry: "bg-coral text-ink", sage: "bg-mint-soft text-mint-ink", honey: "bg-sun-soft text-[#7a5200]",
  danger: "bg-danger-soft text-danger", ink: "bg-ink text-white", sky: "bg-cobalt-soft text-cobalt-deep",
};
export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-2xs font-bold uppercase tracking-[0.08em]", TONE[tone], className)}>{children}</span>;
}

export function Price({ price, compare_at, from, size = "md", className }: { price: number; compare_at: number | null; from?: boolean; size?: "sm" | "md" | "lg"; className?: string }) {
  const sale = onSale({ price, compare_at });
  const big = size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-[15px]";
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cn(big, "font-semibold tabular-nums", sale ? "text-coral-ink" : "text-ink")}>{from && <span className="font-normal text-ink-3 text-[0.85em]">From </span>}{rs(price)}</span>
      {sale && <><s className="text-[13px] text-ink-3 tabular-nums" aria-label={`was ${rs(compare_at)}`}>{rs(compare_at)}</s><span className="sr-only">{percentOff({ price, compare_at })}% off</span></>}
    </p>
  );
}

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  const v = Math.round(value);
  return (
    <span className={cn("inline-flex gap-px", className)} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={i <= v ? "text-sun" : "text-line-2"}>
          <path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}

export function Breadcrumbs({ items, className }: { items: [string, string?][]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-3">
        {items.map(([label, href], i) => (
          <li key={i} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className="text-line-2">/</span>}
            {href && i < items.length - 1 ? <a href={href} className="hover:text-cobalt transition-colors">{label}</a> : <span aria-current="page" className="text-ink-2">{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SectionHeading({ id, eyebrow, title, text, action, className }: { id: string; eyebrow?: string; title: ReactNode; text?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10", className)}>
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 id={id} className="text-[32px] md:text-[46px]">{title}</h2>
        {text && <p className="mt-3 text-base leading-relaxed text-ink-3">{text}</p>}
      </div>
      {action}
    </div>
  );
}

export function Notice({ tone = "neutral", icon = "info", children, className }: { tone?: "neutral" | "sage" | "danger" | "honey"; icon?: string; children: ReactNode; className?: string }) {
  const t = { neutral: "bg-sand text-ink-2 border-line", sage: "bg-sage-soft text-[#2f4d3e] border-[#cfe0d5]", danger: "bg-danger-soft text-danger border-[#f3c9c4]", honey: "bg-honey-soft text-[#6b4c12] border-[#efdcae]" }[tone];
  return (
    <div className={cn("flex gap-3 rounded-field border px-4 py-3 text-sm leading-6", t, className)} role={tone === "danger" ? "alert" : "status"}>
      <Icon name={icon} size={18} className="mt-[3px] shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function EmptyState({ icon = "box", title, text, children }: { icon?: string; title: string; text?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <span className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-cobalt-soft text-cobalt"><Icon name={icon} size={26} /></span>
      <h2 className="text-2xl">{title}</h2>
      {text && <p className="mt-2 text-[15px] text-ink-3">{text}</p>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

export const Skeleton = ({ className }: { className?: string }) => <div className={cn("animate-pulse rounded-media bg-sand", className)} aria-hidden="true" />;
