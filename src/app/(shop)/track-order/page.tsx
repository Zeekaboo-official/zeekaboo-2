// Track an order with its number and mobile number (old /track links are redirected here).
import type { Metadata } from "next";
import { TrackForm } from "@/components/shop/order/TrackForm";
import { AuthShell } from "@/components/shop/account/AuthShell";

export async function generateMetadata(): Promise<Metadata> {
  return { title: { absolute: "Track your order | Zeekaboo" } };
}

export default function TrackOrderPage() {
  return (
    <AuthShell eyebrow="Orders" title="Track your order" lead="Enter the order number from your confirmation and the mobile number you used.">
      <TrackForm />
    </AuthShell>
  );
}
