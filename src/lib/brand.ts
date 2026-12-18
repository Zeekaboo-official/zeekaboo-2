// Brand colour pairs used to give categories, ages and campaign panels their own colour – always the same colour
// for the same category (by its place in the menu), so the shop feels colourful but consistent.
export interface Tint { bg: string; soft: string; text: string; solid: string; hex: string }
export const TINTS: Tint[] = [
  { bg: "bg-cobalt-soft", soft: "bg-cobalt-50", text: "text-cobalt-deep", solid: "bg-cobalt", hex: "#2443D6" },
  { bg: "bg-coral-soft", soft: "bg-[#FFF1ED]", text: "text-coral-ink", solid: "bg-coral", hex: "#FF6A55" },
  { bg: "bg-sun-soft", soft: "bg-[#FFF8E3]", text: "text-[#7a5200]", solid: "bg-sun", hex: "#FFC93C" },
  { bg: "bg-mint-soft", soft: "bg-[#EEFBF6]", text: "text-mint-ink", solid: "bg-mint", hex: "#3CC9A0" },
  { bg: "bg-lavender-soft", soft: "bg-[#F5F3FF]", text: "text-[#4B3CB0]", solid: "bg-lavender", hex: "#A79BF2" },
  { bg: "bg-tangerine-soft", soft: "bg-[#FFF5E9]", text: "text-[#9A4F00]", solid: "bg-tangerine", hex: "#FF9A2E" },
];
export const tint = (i: number) => TINTS[((i % TINTS.length) + TINTS.length) % TINTS.length];
// Age groups: each has its own colour and a short line
export const AGE_STYLE: Record<string, { tint: Tint; title: string; line: string }> = {
  "0-2": { tint: TINTS[2], title: "0–2 years", line: "First giggles & discoveries" },
  "3-5": { tint: TINTS[1], title: "3–5 years", line: "Pretend, build & explore" },
  "6-8": { tint: TINTS[3], title: "6–8 years", line: "Make, race & invent" },
  "9+": { tint: TINTS[0], title: "9+ years", line: "Challenges & big projects" },
};

// The same colour for the same category everywhere (menu, tiles, product cards, category banner)
export function tintFor(slug: string | null | undefined): Tint {
  let h = 0; for (const ch of slug || "") h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}
