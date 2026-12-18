"use client";
// Short confirmation at the bottom of the screen ("Added to your bag"), read out by screen readers.
import { useStore } from "@/lib/store";
import { cn } from "@/components/ui/primitives";

export function Toast() {
  const { toastText, toastOn } = useStore();
  return (
    <div role="status" aria-live="polite" className={cn("pointer-events-none fixed inset-x-0 bottom-6 z-[90] flex justify-center px-4 transition-all duration-200", toastOn ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2")}>
      {toastText && <p className="rounded-full bg-ink px-5 py-2.5 text-sm text-white shadow-pop">{toastText}</p>}
    </div>
  );
}
