// Thin bar at the very top: the shop's announcements (Admin → Settings → Announcements), one at a time on phones.
import { SITE } from "@/lib/site";

export function AnnouncementBar({ messages }: { messages: string[] }) {
  const list = (messages.length ? messages : [SITE.defaultAnnouncement]).slice(0, 3);
  return (
    <div className="bg-ink text-white">
      <div className="container-page flex h-9 items-center justify-center gap-8 text-[12.5px] tracking-wide text-white/85">
        {list.map((m, i) => <p key={i} className={i > 0 ? "hidden md:block" : "truncate"}>{m}</p>)}
      </div>
    </div>
  );
}
