// Words and colours for order, payment and other states in the admin portal.
import type { Tone } from "@/components/ui/primitives";

export const ORDER_STATUS: Record<string, [string, Tone]> = {
  pending: ["New", "berry"], confirmed: ["Confirmed", "sky"], packed: ["Packed", "sky"], shipped: ["Shipped", "honey"], delivered: ["Delivered", "sage"], cancelled: ["Cancelled", "neutral"],
};
export const PAY_STATUS: Record<string, [string, Tone]> = {
  unpaid: ["Unpaid", "neutral"], awaiting_verification: ["Check payment", "honey"], paid: ["Paid", "sage"], failed: ["Failed", "danger"], refunded: ["Refunded", "sky"],
};
export const METHOD: Record<string, string> = { cod: "Cash on delivery", payfast: "PayFast", bank: "Bank transfer" };
export const ROLE: Record<string, string> = { owner: "Owner", manager: "Manager", staff: "Staff" };
export const AGES = ["0-2", "3-5", "6-8", "9+"] as const;

export const rs = (n: number | string | null | undefined) => "Rs " + Math.round(Number(n) || 0).toLocaleString("en-US");
export const num = (n: number | string | null | undefined) => (Number(n) || 0).toLocaleString("en-US");
export const when = (d: string | Date | null | undefined) => (d ? new Date(d).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" }) : "—");
export const day = (d: string | Date | null | undefined) => (d ? new Date(d).toLocaleDateString("en-PK", { dateStyle: "medium" }) : "—");
export const ago = (d: string | Date) => {
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now"; if (s < 3600) return `${Math.floor(s / 60)} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return day(d);
};
