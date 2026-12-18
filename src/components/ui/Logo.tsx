// The Zeekaboo brand marks, drawn inline from the generated outlines (tools/brand): the wordmark "zeekaboo" whose
// last two o's are peeking eyes, and the compact icon (two eyes peeking over an edge).
//   tone "brand": cobalt letters, midnight pupils (light backgrounds) · "dark": cream letters, sunshine eyes (dark
//   backgrounds) · "ink": midnight letters, cobalt pupils · "white": all white, for photos and cobalt panels.
import { useId } from "react";
import { WORDMARK } from "./brand-marks";
import { cn } from "./primitives";

type Tone = "brand" | "dark" | "ink" | "white";
const TONES: Record<Tone, [letters: string, pupil: string, sclera: string]> = {
  brand: ["#2443D6", "#141A3A", "#FFFFFF"], dark: ["#FFF8EF", "#141A3A", "#FFC93C"],
  ink: ["#141A3A", "#2443D6", "#FFFFFF"], white: ["#FFFFFF", "#2443D6", "#FFFFFF"],
};

export function Logo({ className, tone = "brand", title = "Zeekaboo", eyesMove = false }: { className?: string; tone?: Tone; title?: string; eyesMove?: boolean }) {
  const id = useId().replace(/:/g, "");
  const [l, p, s] = TONES[tone];
  return (
    <svg viewBox={WORDMARK.viewBox} className={cn("h-8 w-auto", className)} role="img" aria-label={title}>
      <defs>{WORDMARK.eyes.map((e, i) => <clipPath key={i} id={`${id}e${i}`}><path d={e.counter} /></clipPath>)}</defs>
      <path fill={l} d={WORDMARK.letters} />
      {WORDMARK.eyes.map((e, i) => (
        <g key={i}>
          <path fill={s} d={e.counter} />
          <g clipPath={`url(#${id}e${i})`}>
            <g className={eyesMove ? "animate-peek" : undefined} style={{ transformBox: "fill-box" }}>
              <circle cx={e.cx} cy={e.cy} r={e.r} fill={p} />
              <circle cx={e.gx} cy={e.gy} r={e.gr} fill="#FFFFFF" />
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
}

// The square icon ("Peeko"): two eyes peeking over an edge.
export function BrandIcon({ className, bg = "#2443D6", edge = "#FFC93C", sclera = "#FFFFFF", title }: { className?: string; bg?: string; edge?: string; sclera?: string; title?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 512 512" className={cn("size-10", className)} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <clipPath id={`${id}sq`}><rect width="512" height="512" rx="120" /></clipPath>
        {[186, 326].map((cx) => <clipPath key={cx} id={`${id}e${cx}`}><ellipse cx={cx} cy="250" rx="64" ry="92" /></clipPath>)}
      </defs>
      <g clipPath={`url(#${id}sq)`}>
        <rect width="512" height="512" fill={bg} />
        {[186, 326].map((cx) => (
          <g key={cx}>
            <ellipse cx={cx} cy="250" rx="64" ry="92" fill={sclera} />
            <g clipPath={`url(#${id}e${cx})`}><circle cx={cx + 22} cy="222" r="44" fill="#141A3A" /><circle cx={cx + 36} cy="208" r="12" fill="#FFFFFF" /></g>
          </g>
        ))}
        <path d="M-20 392 C 120 336, 392 336, 532 392 L 532 532 L -20 532 Z" fill={edge} />
      </g>
    </svg>
  );
}
