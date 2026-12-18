// Admin log in. Already logged in → the dashboard (or the page that was asked for).
import { redirect } from "next/navigation";
import { getAdminMe } from "@/lib/server-api";
import { LoginForm } from "@/components/admin/LoginForm";
import { BrandIcon, Logo } from "@/components/ui/Logo";

const safe = (n?: string) => (n && /^\/admin(\/|$|\?)/.test(n) && !n.startsWith("//") ? n : "/admin");

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getAdminMe()) redirect(safe(next));
  return (
    <div className="admin-ui relative grid min-h-dvh place-items-center overflow-hidden px-4 py-12">
      <span aria-hidden="true" className="blob absolute -left-32 -top-32 size-96 bg-cobalt-soft" />
      <span aria-hidden="true" className="absolute -bottom-24 -right-24 size-80 rounded-full bg-coral-soft" />
      <div className="relative w-full max-w-sm">
        <div className="flex flex-col items-center gap-3"><BrandIcon className="size-16" /><Logo className="h-8" /></div>
        <h1 className="mt-6 text-center font-sans text-lg font-semibold tracking-normal">Log in to the admin portal</h1>
        <div className="mt-6 rounded-card border border-line bg-surface p-6 sm:p-7"><LoginForm next={safe(next)} /></div>
        <p className="mt-6 text-center text-sm text-ink-3"><a href="/" className="hover:text-ink">← Back to the shop</a></p>
      </div>
    </div>
  );
}
