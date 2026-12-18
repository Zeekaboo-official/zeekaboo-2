// Shapes of the data the Express API sends (backend/controllers/store.controller.js, backend/services/catalog.js).
export type Color = "pink" | "gold" | "teal" | "ink" | "sky" | "mint" | "lav" | string;
export type AgeId = "0-2" | "3-5" | "6-8" | "9+";

export interface ProductImage { id: number; small: string; large: string; alt?: string; credit?: string }
export interface Named { slug: string; name: string }

export interface Product {
  id: number;
  slug: string;
  name: string;
  description: string;
  ages: AgeId[];
  price: number;
  compare_at: number | null;
  stock: number;
  badge: string;
  featured: boolean;
  art: string;
  color: Color;
  images: ProductImage[];
  created_at: string;
  category: Named | null;
  brand?: Named | null;
  subcategory?: Named | null;
  rating?: { average: number; count: number } | null;
  // options (colour, size…): summary in lists, full list on the product page
  variants?: { count: number; label: string; min: number; max: number } | null;
  variantOptions?: VariantOption[];
  // product page only
  sku?: string;
  features?: string[];
  specs?: [string, string][];
}

export interface VariantOption { id: number; name: string; sku: string; price: number; compare_at: number | null; stock: number; position: number; active: boolean }

export interface ProductReview {
  id: number; name: string; place?: string; text: string; rating: number | null; title?: string;
  review_date?: string | null; created?: string; verified?: boolean;
}
export interface ProductDetail {
  product: Product; related: Product[]; together?: Product[];
  reviews?: { items: ProductReview[]; summary: { average: number; count: number; counts: number[] } | null };
}
export interface Brand { slug: string; name: string; description?: string; logo?: string; featured?: boolean; count: number }

export interface Category {
  slug: string;
  name: string;
  description: string;
  art: string;
  color: Color;
  extra: [string, Color][];
  image: string;
  cover?: { small: string; large: string } | null;
  count: number;
  ages: AgeId[];
  subs?: { slug: string; name: string; count: number }[];
}

export interface Slide {
  id: number; theme: string; tag: string; title: string; highlight: string; text: string;
  button: string; link: string; sticker: string; art: string; image: string;
}

export interface Video { title: string; kind: "youtube" | "file"; src: string; poster?: string }

export interface Review {
  id?: number; name: string; place?: string; text: string; rating?: number | null; title?: string;
  verified?: boolean; review_date?: string; product_slug?: string; product_name?: string; product_image?: string; sample?: boolean;
}

export interface Delivery { karachiFee: number; otherFee: number; freeOver: number; karachiDays: string; otherDays: string }

export interface Settings {
  storeName: string; tagline: string; whatsapp: string; phone: string; email: string; address: string;
  mapsQuery: string; hours: string; announcements: string[];
  social: Partial<Record<"facebook" | "instagram" | "tiktok" | "youtube", string>>;
  delivery: Delivery; cities: string[]; slides: Slide[]; lowStockAlert: number;
  giftWrap?: { fee: number } | null;
  seo?: { title?: string; description?: string }; videos: Video[];
  stats: { title: string; items: { value: string; label: string }[] } | null; statsHidden: boolean;
}

export type PayMethod = "cod" | "payfast" | "bank";
export interface PaymentOption { id: "online" | "cod" | "bank"; method: PayMethod; available: boolean }

export interface Boot {
  settings: Settings;
  paymentMethods: PayMethod[];
  paymentOptions: PaymentOption[];
  hasSales: boolean;
  hasOffers?: boolean;
  otp: boolean;
  counts: { products: number; categories: number };
  reviews: Review[];
  reviewSummary: { count: number; average: number } | null;
  bankAccounts: string;
  provinces: string[];
  categories: Category[];
  brands?: Brand[];
  wishlistSync?: boolean;
}

export interface HomeData {
  hero: Product[]; featured: Product[]; best: Product[]; arrivals: Product[];
  ages: Record<string, { count: number; image: ProductImage | null; art: string | null }>;
  campaign: { saleCount: number; maxOff: number; toy: Product | null } | null;
  newCount: number;
}


export interface Facets { brands: (Named & { count: number })[]; subcategories: (Named & { count: number })[]; rated?: number }
export interface ProductList { items: Product[]; total: number; page: number; limit: number; facets?: Facets }
export interface Suggestions { products: { slug: string; name: string; price: number; compare_at: number | null; image: string; art: string; color: string; category: string }[]; total: number; categories: Named[]; brands: Named[] }

export interface PageContent { slug: string; title: string; body: string; updated_at?: string }

export interface SeoMeta {
  status?: number; title: string; description: string; canonical?: string; robots?: string;
  image?: string; type?: string; data?: Record<string, unknown>[];
}

export interface OrderItem { name: string; price: number; qty: number; image?: string; variant_name?: string }
export interface OrderEvent { message: string; created_at: string }
export interface Order {
  number: string; status: string; statusLabel: string; payment_method: PayMethod; paymentLabel: string;
  payment_status: string; payment_ref?: string; proofUploaded: boolean;
  customer_name: string; phone: string; email?: string; city: string; address: string; notes?: string;
  province?: string; area?: string; postal_code?: string; shipping_method?: string;
  subtotal: number; discount: number; delivery_fee: number; total: number; coupon_code?: string;
  gift_wrap?: boolean; gift_wrap_fee?: number; gift_message?: string;
  created_at: string; items: OrderItem[]; events: OrderEvent[];
}

export interface CustomerAddress { id: number; label: string; name: string; phone: string; city: string; address: string; is_default: boolean }
export interface Customer { id: number; email: string; name: string; phone: string }
