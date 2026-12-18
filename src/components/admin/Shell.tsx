"use client";
// The admin portal frame: side menu (only what the admin's role allows), top bar with the page's place, the
// "new orders" count, a link to the shop and log out. On phones the menu slides in from the left.
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { adminApi } from "@/lib/admin/api";
import { ROLE } from "@/lib/admin/labels";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/components/ui/primitives";
import { BrandIcon, Logo } from "@/components/ui/Logo";
import { useAdmin } from "./AdminProvider";

export const NAV: { group: string; items: [href: string, label: string, icon: string, perm: string | null][] }[] = [
  { group: "", items: [["/admin", "Dashboard", "chart", "dashboard"]] },
  { group: "Sales", items: [["/admin/orders", "Orders", "receipt", "orders"], ["/admin/payments", "Payments", "card", "payments"], ["/admin/customers", "Customers", "users", "customers"], ["/admin/coupons", "Discount codes", "tag", "coupons"]] },
  { group: "Catalogue", items: [["/admin/products", "Products", "box", "products"], ["/admin/inventory", "Inventory", "layers", "inventory"], ["/admin/categories", "Categories", "grid", "categories"], ["/admin/brands", "Brands", "star", "brands"], ["/admin/reviews", "Reviews", "message", "reviews"]] },
  { group: "Content", items: [["/admin/banners", "Banners", "image", "content"], ["/admin/pages", "Pages", "file", "pages"], ["/admin/messages", "Messages", "mail", "messages"], ["/admin/subscribers", "Subscribers", "megaphone", "subscribers"]] },
  { group: "Administration", items: [["/admin/settings", "Store settings", "settings", "settings"], ["/admin/users", "Admin users", "lock", "users"], ["/admin/audit", "Audit log", "history", "audit"]] },
];

export function Shell({ children }: { children: ReactNode }) {
  const { me, storeName, can } = useAdmin();
  const path = usePathname() || "/admin";
  const [open, setOpen] = useState(false);
  const [newOrders, setNewOrders] = useState(0);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!can("dashboard")) return;
    const load = () => { if (!document.hidden) adminApi<{ byStatus: Record<string, number> }>("/dashboard").then((d) => setNewOrders(Number(d.byStatus.pending) || 0)).catch(() => {}); };
    load(); const t = setInterval(load, 60000); return () => clearInterval(t);
  }, [can]);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(href + "/"));

  async function logout() { await adminApi("/logout", { method: "POST" }).catch(() => {}); window.location.href = "/admin/login"; }

  const menu = (
    <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 pb-6">
      {NAV.map((g) => {
        const items = g.items.filter(([, , , p]) => !p || can(p));
        if (!items.length) return null;
        return (
          <div key={g.group || "top"} className="mt-5 first:mt-2">
            {g.group && <p className="px-3 pb-1.5 text-2xs font-semibold uppercase tracking-[0.14em] text-white/40">{g.group}</p>}
            <ul className="space-y-0.5">
              {items.map(([href, label, icon]) => (
                <li key={href}>
                  <a href={href} aria-current={active(href) ? "page" : undefined}
                    className={cn("flex items-center gap-3 rounded-field px-3 py-2 text-sm font-medium transition-colors", active(href) ? "bg-cobalt text-white shadow-brand" : "text-white/70 hover:bg-white/8 hover:text-white")}>
                    <Icon name={icon} size={18} />{label}
                    {href === "/admin/orders" && newOrders > 0 && <span className={cn("ml-auto rounded-full px-2 py-px text-xs font-semibold tabular-nums", active(href) ? "bg-white/20" : "bg-coral text-ink")} aria-label={`${newOrders} new`}>{newOrders}</span>}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const side = (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
        <a href="/admin" aria-label="Zeekaboo admin home" className="flex items-center gap-2.5"><BrandIcon className="size-8" /><Logo tone="dark" className="h-[18px]" /></a>
        <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-2xs font-semibold uppercase tracking-[0.1em] text-sun">Admin</span>
      </div>
      {menu}
      <div className="border-t border-white/10 p-4">
        <a href="/admin/account" className="flex items-center gap-3 rounded-field p-2 hover:bg-white/8">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-coral text-sm font-semibold text-ink">{(me.name || me.email).slice(0, 1).toUpperCase()}</span>
          <span className="min-w-0"><span className="block truncate text-sm font-medium">{me.name || me.email}</span><span className="block text-xs text-white/50">{ROLE[me.role] || me.role}</span></span>
        </a>
      </div>
    </div>
  );

  return (
    <div className="admin-ui min-h-dvh text-ink lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{side}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40 animate-fade-in" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] animate-slide-in-left shadow-pop" aria-label="Admin menu">{side}</aside>
        </div>
      )}
      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
        <button type="button" className="grid size-10 place-items-center rounded-full hover:bg-sand lg:hidden" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" /></button>
        <p className="truncate text-sm text-ink-3">{storeName}</p>
        <div className="ml-auto flex items-center gap-1">
          <a href="/" target="_blank" rel="noopener" className="hidden h-9 items-center gap-1.5 rounded-field px-3 text-sm text-ink-2 hover:bg-sand sm:inline-flex">View store<Icon name="external" size={14} /></a>
          <button type="button" onClick={logout} className="inline-flex h-9 items-center gap-1.5 rounded-field px-3 text-sm text-ink-2 hover:bg-sand"><Icon name="logout" size={16} />Log out</button>
        </div>
      </header>
      <main id="main" className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
