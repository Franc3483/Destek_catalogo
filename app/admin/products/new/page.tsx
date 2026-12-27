import { withReadFallback } from "@/lib/supabase/server";
import { ProductForm } from "@/components/ProductForm";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const { data: categories } = await withReadFallback<
    { id: string; name: string; slug: string }[]
  >((supabase) =>
    supabase
      .from("categories")
      .select("id, name, slug")
      .order("sort_order", { ascending: true })
  );

  return <ProductForm categories={categories || []} />;
}
