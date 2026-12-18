// The Zeekaboo wordmark (set in the display serif, with the brand's berry full stop).
import { cn } from "./primitives";

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn("font-display font-normal tracking-[-0.02em] leading-none", light ? "text-white" : "text-ink", className)}>
      zeekaboo<span className="text-berry">.</span>
    </span>
  );
}
