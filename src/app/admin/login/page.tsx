// Admin log in. Already logged in → the dashboard (or the page that was asked for).
import { redirect } from "next/navigation";
import { getAdminMe } from "@/lib/server-api";
import { LoginForm } from "@/components/admin/LoginForm";

const safe = (n?: string) => (n && /^\/admin(\/|$|\?)/.test(n) && !n.startsWith("//") ? n : "/admin");

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getAdminMe()) redirect(safe(next));
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4 py-12">
      <div className="w-full max-w-sm">
        <p className="text-center font-display text-3xl tracking-tight">zeekaboo<span className="text-berry">.</span></p>
        <h1 className="mt-6 text-center font-sans text-lg font-semibold tracking-normal">Log in to the admin portal</h1>
        <div className="mt-6 rounded-card border border-line bg-surface p-6 sm:p-7"><LoginForm next={safe(next)} /></div>
        <p className="mt-6 text-center text-sm text-ink-3"><a href="/" className="hover:text-ink">← Back to the shop</a></p>
      </div>
    </div>
  );
}
