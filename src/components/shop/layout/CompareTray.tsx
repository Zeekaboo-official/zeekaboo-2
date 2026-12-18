"use client";
// A small floating link to the comparison page, shown only while toys are chosen for comparing (not on that page itself).
import { usePathname } from "next/navigation";
import { useLists } from "@/lib/lists";
import { Icon } from "@/components/ui/Icon";

export function CompareTray() {
  const { compare } = useLists();
  const path = usePathname();
  if (!compare.length || path === "/compare" || path?.startsWith("/checkout")) return null;
  return (
    <a href="/compare" className="fixed bottom-5 left-5 z-40 inline-flex h-11 animate-fade-in items-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-white shadow-pop hover:bg-ink-2">
      <Icon name="compare" size={18} />Compare<span className="grid min-w-5 place-items-center rounded-full bg-white/15 px-1.5 text-xs tabular-nums">{compare.length}</span>
    </a>
  );
}
