import { notFound } from "next/navigation";
import { withReadFallback } from "@/lib/supabase/server";
import { ProductForm } from "@/components/ProductForm";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [productResult, categoriesResult] = await Promise.all([
    withReadFallback<any>((supabase) =>
      supabase.from("products").select("*").eq("id", id).single()
    ),
    withReadFallback<{ id: string; name: string; slug: string }[]>((supabase) =>
      supabase
        .from("categories")
        .select("id, name, slug")
        .order("sort_order", { ascending: true })
    ),
  ]);

  const product = productResult.data;
  const categories = categoriesResult.data;

  if (productResult.error || !product) {
    notFound();
  }

  return <ProductForm categories={categories || []} product={product} />;
}
