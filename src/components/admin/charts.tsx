"use client";
// Small dependency-free SVG charts for the dashboard. Values are always the real numbers from the API; a day with
// no sales shows as zero, never as an estimate.
import { useState } from "react";

const fmtK = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "k" : String(n));

export function AreaChart({ data, label, format = (n: number) => String(n) }: { data: { x: string; y: number }[]; label: string; format?(n: number): string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 220, P = { l: 44, r: 12, t: 12, b: 26 };
  const max = Math.max(1, ...data.map((d) => d.y));
  const nice = Math.pow(10, Math.floor(Math.log10(max))); const top = Math.ceil(max / nice) * nice;
  const X = (i: number) => P.l + (i * (W - P.l - P.r)) / Math.max(1, data.length - 1);
  const Y = (v: number) => H - P.b - (v / top) * (H - P.t - P.b);
  const line = data.map((d, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(d.y).toFixed(1)}`).join("");
  const area = `${line}L${X(data.length - 1)},${H - P.b}L${X(0)},${H - P.b}Z`;
  const ticks = [0, top / 2, top];
  const h = hover !== null ? data[hover] : null;
  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => { const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * W; setHover(Math.max(0, Math.min(data.length - 1, Math.round(((x - P.l) / (W - P.l - P.r)) * (data.length - 1))))); }}>
        {ticks.map((t) => (
          <g key={t}><line x1={P.l} x2={W - P.r} y1={Y(t)} y2={Y(t)} stroke="var(--color-line)" strokeDasharray={t ? "3 4" : undefined} />
            <text x={P.l - 8} y={Y(t) + 4} textAnchor="end" fontSize="11" fill="var(--color-ink-3)">{fmtK(t)}</text></g>
        ))}
        <path d={area} fill="var(--color-cobalt)" opacity="0.08" />
        <path d={line} fill="none" stroke="var(--color-cobalt)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (i % Math.ceil(data.length / 6) === 0 || i === data.length - 1) && (
          <text key={d.x} x={X(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize="11" fill="var(--color-ink-3)">{new Date(d.x + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</text>
        ))}
        {h && hover !== null && <><line x1={X(hover)} x2={X(hover)} y1={P.t} y2={H - P.b} stroke="var(--color-ink-4)" /><circle cx={X(hover)} cy={Y(h.y)} r="4" fill="var(--color-cobalt)" stroke="#fff" strokeWidth="2" /></>}
      </svg>
      {h && hover !== null && (
        <div className="pointer-events-none absolute top-0 rounded-field bg-ink px-2.5 py-1.5 text-xs text-white shadow-pop" style={{ left: `${(X(hover) / W) * 100}%`, transform: `translateX(${hover > data.length / 2 ? "-105%" : "5%"})` }}>
          <b className="block">{format(h.y)}</b>{new Date(h.x + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
        </div>
      )}
      <table className="sr-only"><caption>{label}</caption><tbody>{data.map((d) => <tr key={d.x}><th>{d.x}</th><td>{format(d.y)}</td></tr>)}</tbody></table>
    </figure>
  );
}

export function BarList({ items, format = (n: number) => String(n), empty = "No data for this period yet." }: { items: { label: string; value: number; sub?: string; href?: string }[]; format?(n: number): string; empty?: string }) {
  if (!items.length) return <p className="py-6 text-center text-sm text-ink-3">{empty}</p>;
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            {i.href ? <a href={i.href} className="truncate hover:underline">{i.label}</a> : <span className="truncate">{i.label}</span>}
            <span className="shrink-0 tabular-nums text-ink-2">{format(i.value)}{i.sub && <span className="ml-1.5 text-xs text-ink-3">{i.sub}</span>}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-cobalt" style={{ width: `${(i.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
