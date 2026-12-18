// SITE CONFIG – what appears where on the storefront, without touching layout code. Store content that changes often
// (products, categories, brands, banners, page texts, phone, address, delivery fees) is edited in the admin portal.
export const SITE = {
  // Home page, top to bottom (each name is a section in src/components/shop/home/). Kept short on purpose: a section
  // with nothing to show (e.g. "trending" before the first orders) is left out automatically.
  homeSections: ["hero", "categories", "featured", "promo", "ages", "arrivals", "benefits"] as const,

  // Main menu (desktop bar and phone menu). "categories" opens the mega menu; items with needsSales only appear once
  // there are real orders; "brands" only when brands with toys exist.
  mainNav: [
    { label: "Shop all", href: "/shop" },
    { label: "Categories", href: "/shop", mega: true },
    { label: "New arrivals", href: "/shop?type=new&sort=new" },
    { label: "Best sellers", href: "/shop?sort=best", needsSales: true },
    { label: "Brands", href: "/brands", needsBrands: true },
    { label: "Offers", href: "/shop?type=sale" },
    { label: "Gift ideas", href: "/category/gifts-activity" },
  ] as { label: string; href: string; mega?: boolean; needsSales?: boolean; needsBrands?: boolean }[],

  // Curated collections in the mega menu (links to filtered lists)
  collections: [
    { label: "Toys for babies", href: "/shop?age=0-2" },
    { label: "Learning & STEM", href: "/category/learning-stem" },
    { label: "Under Rs 1,500", href: "/shop?max=1500" },
    { label: "Top picks", href: "/shop?type=featured" },
  ],

  searchPlaceholder: "Search toys, games, brands…",

  // Footer columns
  footer: {
    shop: [
      { href: "/shop", label: "All toys" },
      { href: "/shop?type=new&sort=new", label: "New arrivals" },
      { href: "/shop?type=sale", label: "Offers" },
      { href: "/brands", label: "Brands" },
      { href: "/wishlist", label: "Wish list" },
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
    title: "Join the Zeekaboo list",
    text: "New arrivals, gift ideas and offers – a short email, now and then.",
    button: "Subscribe",
  },
  // shown when the admin portal has no announcement
  defaultAnnouncement: "Delivery across Pakistan · Cash on delivery available",
};
