import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/views/products/ProductForm";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return <Suspense><ProductForm key={id} id={id} /></Suspense>;
}
