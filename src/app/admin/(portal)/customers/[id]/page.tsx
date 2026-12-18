import { Suspense } from "react";
import { CustomerDetail } from "@/components/admin/views/CustomerDetail";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Suspense><CustomerDetail id={id} /></Suspense>;
}
