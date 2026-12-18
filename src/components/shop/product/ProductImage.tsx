// Product pictures. A photo is shown at the right size for the screen (480 px or 1200 px WebP, chosen by the browser),
// lazy-loaded below the fold, in a fixed square so the page never jumps. A toy without a photo shows a quiet
// tone-on-tone drawing of its kind of toy, labelled "Photo coming soon" – never a photo of a different toy.
import type { ProductImage as Img } from "@/lib/types";
import { art } from "@/lib/art";
import { cn } from "@/components/ui/primitives";

export function ToyArt({ art: name, className }: { art: string; className?: string }) {
  const svg = art(name || "blocks", "mono");
  return <span aria-hidden="true" className={cn("block size-full", className)} dangerouslySetInnerHTML={{ __html: svg || art("blocks", "mono") }} />;
}

export function ProductImage({ image, alt, artName, sizes = "(min-width: 1024px) 25vw, 50vw", eager = false, label = true, className, imgClassName }:
  { image?: Img | null; alt: string; artName: string; sizes?: string; eager?: boolean; label?: boolean; className?: string; imgClassName?: string }) {
  if (image) {
    return (
      <img src={image.small} srcSet={`${image.small} 480w, ${image.large} 1200w`} sizes={sizes} alt={image.alt || alt}
        loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : undefined} width={600} height={600}
        className={cn("size-full object-cover", imgClassName, className)} />
    );
  }
  return (
    <span className={cn("relative flex size-full items-center justify-center bg-sand", className)}>
      <span className="block size-[62%]"><ToyArt art={artName} /></span>
      {label && <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-surface/80 px-2.5 py-1 text-2xs font-medium tracking-wide text-ink-3">Photo coming soon</span>}
      <span className="sr-only">{alt} (photo coming soon)</span>
    </span>
  );
}
