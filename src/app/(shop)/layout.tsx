// Every storefront page (home, shop, products, checkout, account…) is drawn inside the shop frame.
import { ShopFrame } from "@/components/shop/layout/ShopFrame";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <ShopFrame>{children}</ShopFrame>;
}
