// A narrow, centred page for short forms (log in, sign up, password, track an order).
import type { ReactNode } from "react";

export function AuthShell({ eyebrow, title, lead, children, footer }: { eyebrow?: string; title: string; lead?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="container-page flex justify-center py-14 md:py-20">
      <div className="w-full max-w-md">
        {eyebrow && <p className="eyebrow mb-3 text-center">{eyebrow}</p>}
        <h1 className="text-center text-[34px] leading-tight">{title}</h1>
        {lead && <p className="mx-auto mt-3 max-w-sm text-center text-[15px] text-ink-3">{lead}</p>}
        <div className="mt-10 rounded-card border border-line bg-surface p-6 sm:p-8">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-ink-3">{footer}</div>}
      </div>
    </div>
  );
}
