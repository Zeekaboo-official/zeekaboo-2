// Types and small helpers shared by the admin product screens (list, form, import) and inventory.
export interface AdminImage { id: number; small: string; large: string; alt?: string; credit?: string }
export interface AdminVariant { id: number; name: string; sku: string; price: number; own_price: number | null; compare_at: number | null; own_compare_at: number | null; stock: number; position: number; active: boolean }
export interface AdminProduct {
  id: number; slug: string; name: string; description: string; ages: string[]; price: number; compare_at: number | null; stock: number;
  badge: string; featured: boolean; art: string; color: string; images: AdminImage[]; created_at: string;
  category: { slug: string; name: string } | null; brand: { slug: string; name: string } | null; subcategory: { slug: string; name: string } | null;
  variants: { count: number; label: string; min: number; max: number } | null;
  sku: string; features: string[]; specs: [string, string][]; seo: { title: string; description: string };
  active: boolean; category_id: number | null; brand_id: number | null; tags: string;
  // product detail only
  variant_label?: string; variantOptions?: AdminVariant[]; inOrders?: number;
}
export interface ProductPage { items: AdminProduct[]; total: number; page: number; limit: number }
export interface AdminCategory { id: number; name: string; slug: string; active: boolean; product_count: number }
export interface AdminBrand { id: number; name: string; slug: string; active: boolean; product_count: number }

export const BADGES = ["", "New", "Sale", "Best seller", "Gift idea"];
export const ARTS = ["bear", "bunny", "rattle", "blocks", "car", "robot", "pot", "kit", "puzzle", "dice", "duck", "train", "scooter", "ball", "gift", "crayons", "drum", "guitar", "piano", "dino", "doll", "kite", "plane", "flask", "palette", "house", "cube", "star", "xylo", "dog", "mic"];
export const COLORS = ["pink", "gold", "teal", "sky", "mint", "lav"];
