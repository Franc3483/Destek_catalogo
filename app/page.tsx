import { createClient } from "@/lib/supabase/server";
import { ProductCard } from "@/components/ProductCard";
import { SearchFilters } from "@/components/SearchFilters";
import { StoreHeader } from "@/components/StoreHeader";
import { StorefrontProvider } from "@/components/StorefrontProvider";
import { formatPrice } from "@/lib/format";
import { sanitizeSearchTerm } from "@/lib/validations";
import { buildOrderMailtoHref, getStoreInfo } from "@/lib/stores";
import Link from "next/link";
import {
  ShoppingBag,
  ShieldCheck,
  Sparkles,
  SearchX,
  Truck,
  CreditCard,
  BadgeCheck,
  ExternalLink,
  ArrowRight,
  Package,
  Mail,
  Store,
} from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
}

interface ProductBase {
  id: string;
  category_id: string | null;
  title: string;
  slug: string;
  short_description: string | null;
  price_ref: number | null;
  currency: string;
  image_url: string | null;
  image_url_2?: string | null;
  affiliate_url: string;
  store_name?: string | null;
  contact_email?: string | null;
  badge_text: string | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  clicks_count: number;
}

interface ProductWithCategory extends ProductBase {
  categories: { name: string | null } | null;
}

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  const rawCategory = Array.isArray(params.category)
    ? params.category[0]
    : params.category;
  const rawSort = Array.isArray(params.sort) ? params.sort[0] : params.sort;

  const query = sanitizeSearchTerm(rawQuery || "");
  const categoryFilter = rawCategory || "";
  const sort = rawSort || "sort_order";

  const supabase = createClient();

  const { data: categoriesData, error: categoriesError } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  const categories = (categoriesData || []) as Category[];

  let productsQuery = supabase
    .from("products")
    .select("*, categories(name)")
    .eq("is_active", true);

  if (categoryFilter) {
    productsQuery = productsQuery.eq("category_id", categoryFilter);
  }

  if (query) {
    productsQuery = productsQuery.or(
      `title.ilike.%${query}%,short_description.ilike.%${query}%`
    );
  }

  switch (sort) {
    case "price_asc":
      productsQuery = productsQuery.order("price_ref", {
        ascending: true,
        nullsFirst: false,
      });
      break;
    case "price_desc":
      productsQuery = productsQuery.order("price_ref", {
        ascending: false,
        nullsFirst: false,
      });
      break;
    case "clicks":
      productsQuery = productsQuery.order("clicks_count", {
        ascending: false,
      });
      break;
    case "title":
      productsQuery = productsQuery.order("title", { ascending: true });
      break;
    default:
      productsQuery = productsQuery
        .order("is_featured", { ascending: false })
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
  }

  const { data: productsData, error: productsError } = await productsQuery;
  const products = (productsData || []) as ProductWithCategory[];

  const isInitialView = !query && !categoryFilter && sort === "sort_order";
  const featuredProducts = isInitialView
    ? products.filter((p) => p.is_featured)
    : [];
  const spotlightProduct = featuredProducts[0] || products[0] || null;
  const spotlightPrice = spotlightProduct
    ? formatPrice(spotlightProduct.price_ref, spotlightProduct.currency)
    : null;
  const spotlightStoreInfo = spotlightProduct
    ? getStoreInfo(spotlightProduct.store_name, spotlightProduct.affiliate_url)
    : null;
  const spotlightStoreLabel =
    spotlightStoreInfo?.label && spotlightStoreInfo.label !== "Sin definir"
      ? spotlightStoreInfo.label
      : "tienda oficial";

  const activeCategoryName = categoryFilter
    ? categories.find((c) => c.id === categoryFilter)?.name
    : null;

  return (
    <StorefrontProvider>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <StoreHeader initialQuery={query} />

        {/* Hero estilo Tienda Online (visible en vista principal) */}
        {isInitialView && (
          <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white border-b border-slate-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Columna izquierda: propuesta de tienda */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    DESTEK Soluciones · Tienda de ofertas verificadas
                  </div>

                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
                    Tu tienda{" "}
                    <span className="text-amber-400">DESTEK Soluciones</span>{" "}
                    con compra directa en tienda oficial
                  </h1>

                  <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl">
                    Explora productos seleccionados por categoría, guarda tus
                    favoritos y al momento de comprar te llevamos directo a la
                    publicación en tienda oficial.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href="#productos"
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-lg shadow-amber-400/20 transition-all"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      Explorar tienda
                      <ArrowRight className="w-4 h-4" />
                    </a>
                    <div className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 border border-white/15 text-xs sm:text-sm font-medium text-slate-200">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      Pago y envío gestionados por la tienda oficial
                    </div>
                  </div>
                </div>

                {/* Columna derecha: Producto Spotlight / Oferta destacada */}
                {spotlightProduct && (
                  <div className="lg:col-span-5">
                    <div className="bg-white text-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200/80 relative overflow-hidden">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold uppercase tracking-wide">
                          <Sparkles className="w-3 h-3" />
                          {spotlightProduct.badge_text || "Oferta destacada"}
                        </span>
                        <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                          {spotlightProduct.categories?.name || "Recomendado"}
                        </span>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-slate-50 border border-slate-100 p-2.5 flex items-center justify-center shrink-0">
                          {spotlightProduct.image_url ? (
                            <img
                              src={spotlightProduct.image_url}
                              alt={spotlightProduct.title}
                              referrerPolicy="no-referrer"
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <Package className="w-8 h-8 text-slate-300" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="font-bold text-slate-900 text-sm sm:text-base line-clamp-2 leading-snug mb-1.5">
                            {spotlightProduct.title}
                          </h2>
                          <p className="text-2xl font-extrabold text-slate-900 tracking-tight mb-1">
                            {spotlightPrice || "Ver precio en tienda"}
                          </p>
                          <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                            <Store className="w-3.5 h-3.5 shrink-0" />
                            Tienda oficial: {spotlightStoreLabel}
                          </p>
                        </div>
                      </div>

                      {spotlightProduct.affiliate_url &&
                      spotlightProduct.affiliate_url.trim() ? (
                        <Link
                          href={`/go/${spotlightProduct.slug}`}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-sm transition-colors"
                        >
                          <ShoppingBag className="w-4 h-4" />
                          <span>Comprar ahora en {spotlightStoreLabel}</span>
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                      ) : spotlightProduct.contact_email ? (
                        <a
                          href={
                            buildOrderMailtoHref(spotlightProduct) ||
                            `mailto:${spotlightProduct.contact_email}`
                          }
                          className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold rounded-xl shadow-sm transition-colors"
                        >
                          <Mail className="w-4 h-4" />
                          <span>Solicitar pedido / disponibilidad</span>
                        </a>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Franja de beneficios de tienda */}
        {isInitialView && (
          <section className="bg-white border-b border-slate-200/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="flex items-center gap-3 p-2">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Compra directa
                    </p>
                    <p className="text-xs text-slate-500">
                      Checkout en tienda oficial
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Compra Protegida
                    </p>
                    <p className="text-xs text-slate-500">
                      Garantía y devoluciones oficiales
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Envíos rápidos
                    </p>
                    <p className="text-xs text-slate-500">
                      Envío Full y entregas a domicilio
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Múltiples pagos
                    </p>
                    <p className="text-xs text-slate-500">
                      Tarjetas, MSI y pagos en efectivo
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Contenido principal de la tienda */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {(categoriesError || productsError) && (
            <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-semibold">
                No se pudo cargar la tienda desde la base de datos.
              </p>
              <p className="mt-1 break-words">
                {productsError?.message || categoriesError?.message}
              </p>
            </div>
          )}

          <SearchFilters
            categories={categories}
            query={query}
            category={categoryFilter}
            sort={sort}
          />

          {/* Sección de Destacados (solo en vista inicial) */}
          {featuredProducts.length > 0 && (
            <section className="mt-8">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-400/20 text-amber-600 flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                      Lo más destacado
                    </h2>
                    <p className="text-xs text-slate-500">
                      Selección recomendada lista para comprar en tienda oficial
                    </p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                {featuredProducts.map((product) => (
                  <ProductCard key={`feat-${product.id}`} product={product} />
                ))}
              </div>
            </section>
          )}

          {/* Grid principal de productos */}
          <section className="mt-10">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  {query
                    ? `Resultados para "${query}"`
                    : activeCategoryName
                    ? activeCategoryName
                    : "Explora todos los productos"}
                </h2>
                <p className="text-xs text-slate-500">
                  Haz clic en cualquier producto para ver detalles o comprar en
                  tienda oficial
                </p>
              </div>
              <span className="text-xs font-bold text-slate-600 bg-white border border-slate-200 px-3.5 py-1.5 rounded-full shadow-sm">
                {products.length}{" "}
                {products.length === 1 ? "producto" : "productos"}
              </span>
            </div>

            {products.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto my-8 shadow-sm">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                  <SearchX className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1">
                  No encontramos productos
                </h3>
                <p className="text-sm text-slate-500 mb-5">
                  Intenta con otros términos de búsqueda o limpia los filtros
                  activos para ver toda la tienda.
                </p>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center px-5 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition-colors"
                >
                  Ver toda la tienda
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>
        </main>

        {/* Footer estilo Tienda Online */}
        <footer className="bg-slate-950 text-slate-300 mt-16 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-slate-800">
              {/* Marca */}
              <div className="md:col-span-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-white p-0.5 flex items-center justify-center shadow-sm overflow-hidden">
                    <img
                      src="/logo-cuadrado.jpg"
                      alt="Logo DESTEK Soluciones"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  </div>
                  <div>
                    <span className="font-extrabold text-lg text-white block leading-tight">
                      DESTEK <span className="text-amber-400">Soluciones</span>
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      Tienda Online · Productos verificados
                    </span>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-md">
                  Tienda curada de productos recomendados por DESTEK Soluciones.
                  Selecciona lo que necesitas y completa tu compra de forma 100%
                  segura directamente en tienda oficial.
                </p>
              </div>

              {/* Categorías */}
              <div className="md:col-span-3 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                  Categorías
                </h3>
                <ul className="space-y-2 text-xs text-slate-400">
                  <li>
                    <Link
                      href="/"
                      className="hover:text-amber-400 transition-colors"
                    >
                      Toda la tienda
                    </Link>
                  </li>
                  {categories.slice(0, 5).map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={`/?category=${cat.id}#productos`}
                        className="hover:text-amber-400 transition-colors"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Cómo comprar */}
              <div className="md:col-span-4 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                  ¿Cómo funciona la compra?
                </h3>
                <ul className="space-y-2 text-xs text-slate-400">
                  <li className="flex items-start gap-2">
                    <BadgeCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      1. Explora los productos y abre la vista rápida para ver
                      detalles.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BadgeCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      2. Haz clic en{" "}
                      <strong className="text-slate-200">
                        Comprar en tienda oficial
                      </strong>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BadgeCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      3. Finaliza tu pago y envío directamente en la tienda oficial.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
              <p className="max-w-2xl">
                <strong className="text-slate-400">
                  Aviso de transparencia:
                </strong>{" "}
                Este sitio participa en programas de afiliados de distintas
                tiendas oficiales. Los precios de referencia y la disponibilidad
                pueden variar en tiempo real dentro de cada tienda.
              </p>
              <Link
                href="/admin"
                className="text-slate-400 hover:text-amber-400 font-semibold transition-colors shrink-0"
              >
                Panel de administración →
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </StorefrontProvider>
  );
}
