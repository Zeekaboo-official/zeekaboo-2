// Slim bar at the very top: the shop's announcements (Admin → Settings → Announcements). Computers show up to three
// side by side; phones show them one at a time (each fades in every few seconds).
"use client";
import { useEffect, useState } from "react";
import { SITE } from "@/lib/site";

export function AnnouncementBar({ messages }: { messages: string[] }) {
  const list = (messages.length ? messages : [SITE.defaultAnnouncement]).slice(0, 3);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (list.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 4500); return () => clearInterval(t);
  }, [list.length]);
  return (
    <div className="bg-ink text-white">
      <div className="container-page flex h-10 items-center justify-center gap-10 text-[13px] font-medium">
        {list.map((m, k) => (
          <p key={k} className={k === i ? "flex items-center gap-2 truncate animate-fade-in md:flex" : "hidden items-center gap-2 md:flex"}>
            <span aria-hidden="true" className={["size-1.5 shrink-0 rounded-full", ["bg-sun", "bg-coral", "bg-mint"][k % 3]].join(" ")} />{m}
          </p>
        ))}
      </div>
    </div>
  );
}
