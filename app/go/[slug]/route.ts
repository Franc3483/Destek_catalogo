import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { safeDecodeHeader } from "@/lib/geo";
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

  // Lectura pública (no requiere service role): los productos activos son
  // visibles para cualquiera según la política RLS.
  const supabase = createClient();
  const referer = _request.headers.get("referer") || undefined;
  const country = safeDecodeHeader(_request.headers.get("x-vercel-ip-country"));
  const region = safeDecodeHeader(
    _request.headers.get("x-vercel-ip-country-region")
  );
  const city = safeDecodeHeader(_request.headers.get("x-vercel-ip-city"));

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

  // Contabilización del clic: es "mejor esfuerzo" y nunca debe romper la
  // redirección. Requiere una service role key válida; si no la hay, el
  // clic se redirige igual y solo se pierde la métrica.
  try {
    const admin = createAdminClient();
    await admin.rpc("increment_product_clicks", {
      p_product_id: product.id,
    });
    const { error: insertError } = await admin.from("click_events").insert({
      product_id: product.id,
      referer,
      country,
      region,
      city,
    });
    if (
      insertError &&
      /country|region|city|schema cache/i.test(insertError.message)
    ) {
      await admin.from("click_events").insert({
        product_id: product.id,
        referer,
      });
    }
  } catch (err) {
    console.warn("No se pudo registrar el clic:", err);
  }

  return NextResponse.redirect(product.affiliate_url, { status: 302 });
}