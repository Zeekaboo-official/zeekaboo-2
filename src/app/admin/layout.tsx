// The admin portal (/admin/…). Its own frame, never in search results, always drawn fresh.
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: { absolute: "Zeekaboo Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: ReactNode }) { return children; }
