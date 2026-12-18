// The frame of every storefront page: announcement bar, header (menu, search, categories), the page, footer, bag and
// phone menu. Used by app/(shop)/layout.tsx and by the "page not found" page.
import { Suspense, type ReactNode } from "react";
import { getBoot } from "@/lib/server-api";
import { StoreProvider } from "@/lib/store";
import { ListsProvider } from "@/lib/lists";
import { AnnouncementBar } from "./AnnouncementBar";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CartDrawer } from "./CartDrawer";
import { MobileMenu } from "./MobileMenu";
import { Toast } from "./Toast";
import { CompareTray } from "./CompareTray";

export async function ShopFrame({ children }: { children: ReactNode }) {
  const boot = await getBoot();
  return (
    <StoreProvider boot={boot}>
      <ListsProvider>
        <a href="#main" className="sr-only-focusable fixed left-4 top-3 z-[100] rounded-field bg-ink px-4 py-2 text-sm text-white">Skip to content</a>
        <AnnouncementBar messages={boot.settings.announcements || []} />
        <Suspense fallback={<div className="h-16 border-b border-line lg:h-[176px]" />}><Header /></Suspense>
        <main id="main" tabIndex={-1} className="focus:outline-none">{children}</main>
        <Footer boot={boot} />
        <CartDrawer />
        <Suspense><MobileMenu /></Suspense>
        <CompareTray />
        <Toast />
      </ListsProvider>
    </StoreProvider>
  );
}
