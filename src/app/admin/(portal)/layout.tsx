// Every admin screen except the login page. The admin session is checked here on the server before anything is
// drawn: not logged in → the login page. (The admin API checks the session and the role again on every request.)
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminMe } from "@/lib/server-api";
import { AdminProvider } from "@/components/admin/AdminProvider";
import { Shell } from "@/components/admin/Shell";

export default async function PortalLayout({ children }: { children: ReactNode }) {
  const me = await getAdminMe();
  if (!me) {
    const h = await headers();
    const at = h.get("x-zk-path") || "/admin";
    redirect("/admin/login" + (at !== "/admin" ? "?next=" + encodeURIComponent(at) : ""));
  }
  return (
    <AdminProvider me={me.admin} storeName={me.storeName}>
      <Shell>{children}</Shell>
    </AdminProvider>
  );
}
