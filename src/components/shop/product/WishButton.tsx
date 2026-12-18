"use client";
// Heart button: save a toy to the wishlist (or remove it).
import { useLists } from "@/lib/lists";
import { Icon } from "@/components/ui/Icon";

export function WishButton({ p, className, withText = false }: { p: { id: number; name: string }; className?: string; withText?: boolean }) {
  const { isWished, toggleWish, wish } = useLists();
  const on = isWished(p.id) || wish.includes(p.id);
  return (
    <button type="button" className={className} aria-pressed={on} onClick={() => toggleWish(p)}
      aria-label={withText ? undefined : on ? `Remove ${p.name} from your wishlist` : `Save ${p.name} to your wishlist`} title={on ? "In your wishlist" : "Save to wishlist"}>
      <Icon name="heart" size={withText ? 19 : 17} fill={on ? "currentColor" : "none"} />
      {withText && <span>{on ? "Saved" : "Save"}</span>}
    </button>
  );
}
