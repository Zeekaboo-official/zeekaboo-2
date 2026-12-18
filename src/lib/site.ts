import COLLECTIONS from "./collections.json";
// SITE CONFIG – what appears where on the storefront, without touching layout code. Store content that changes often
// (products, categories, brands, banners, page texts, phone, address, delivery fees) is edited in the admin portal.
export const SITE = {
  // Home page, top to bottom (each name is a section in src/components/shop/home/). Every section shows something
  // different: a product appears in at most one product section on the page.
  homeSections: ["hero", "categories", "featured", "campaign", "ages", "bestsellers", "story", "arrivals", "benefits"] as const,

  // Main menu (desktop bar and phone menu). "mega" opens the Shop panel; needsSales only once there are real orders;
  // needsBrands only when brands with toys exist.
  mainNav: [
    { label: "Shop", href: "/shop", mega: true },
    { label: "New in", href: "/shop?type=new&sort=new" },
    { label: "Best sellers", href: "/shop?sort=best", needsSales: true },
    { label: "Gift finder", href: "/gift-finder" },
    { label: "Collections", href: "/collections" },
    { label: "Brands", href: "/brands", needsBrands: true },
    { label: "Offers", href: "/shop?type=sale", needsSale: true },
  ] as { label: string; href: string; mega?: boolean; needsSales?: boolean; needsBrands?: boolean; needsSale?: boolean }[],

  // Curated collections: each is a real, filtered list of toys (/collections/<slug>). "query" uses the same filters as
  // the shop page. The list lives in collections.json (also read by the backend for search-engine titles).
  collections: COLLECTIONS as { slug: string; title: string; line: string; query: string; tint: number; needsSale?: boolean }[],

  searchPlaceholder: "Search toys, games, brands…",

  // Footer columns
  footer: {
    shop: [
      { href: "/shop", label: "All toys" },
      { href: "/shop?type=new&sort=new", label: "New arrivals" },
      { href: "/shop?type=sale", label: "Offers" },
      { href: "/brands", label: "Brands" },
      { href: "/gift-finder", label: "Gift finder" },
      { href: "/collections", label: "Collections" },
      { href: "/wishlist", label: "Wishlist" },
    ],
    help: [
      { href: "/track-order", label: "Track your order" },
      { href: "/shipping-delivery", label: "Shipping & delivery" },
      { href: "/returns-refunds", label: "Returns & exchange" },
      { href: "/contact", label: "Contact us" },
    ],
    company: [
      { href: "/about", label: "About Zeekaboo" },
      { href: "/account", label: "My account" },
      { href: "/privacy-policy", label: "Privacy policy" },
      { href: "/terms-and-conditions", label: "Terms & conditions" },
    ],
  },
  newsletter: {
    title: "Be the first to peek",
    text: "New arrivals, gift ideas and offers – one friendly email now and then. No spam, unsubscribe any time.",
    button: "Subscribe",
  },
  // shown when the admin portal has no announcement
  defaultAnnouncement: "Delivery across Pakistan · Cash on delivery available",
};
