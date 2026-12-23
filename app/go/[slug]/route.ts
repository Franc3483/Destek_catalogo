import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { z } from "zod";

const paramsSchema = z.object({ slug: z.string().min(1) });

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const validation = paramsSchema.safeParse({ slug });
  if (!validation.success) {
    return new NextResponse("Not found", { status: 404 });
  }

  const supabase = createAdminClient();
  const referer = _request.headers.get("referer") || undefined;

  const { data: product, error } = await supabase
    .from("products")
    .select("id, affiliate_url, is_active")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (error || !product) {
    return new NextResponse("Not found", { status: 404 });
  }

  // Validar que la URL de afiliado use https://
  if (!product.affiliate_url || !product.affiliate_url.startsWith("https://")) {
    return new NextResponse("Invalid affiliate URL", { status: 404 });
  }

  try {
    new URL(product.affiliate_url);
  } catch {
    return new NextResponse("Invalid affiliate URL", { status: 404 });
  }

  // Incrementar clics de forma atómica vía RPC
  await supabase.rpc("increment_product_clicks", {
    p_product_id: product.id,
  });

  // Insertar evento de clic (mejor esfuerzo, no romper la redirección)
  await supabase.from("click_events").insert({
    product_id: product.id,
    referer,
  });

  return NextResponse.redirect(product.affiliate_url, { status: 302 });
}