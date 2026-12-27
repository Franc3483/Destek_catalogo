import { createClient } from "@/lib/supabase/server";
import { ProductCard } from "@/components/ProductCard";
import { SearchFilters } from "@/components/SearchFilters";
import { sanitizeSearchTerm } from "@/lib/validations";
import Link from "next/link";
import { ShoppingBag, ShieldCheck, Sparkles, Lock, SearchX } from "lucide-react";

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
  affiliate_url: string;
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
  const rawCategory = Array.isArray(params.category) ? params.category[0] : params.category;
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

  const showFeaturedSection =
    !query && !categoryFilter && sort === "sort_order";
  const featuredProducts = showFeaturedSection
    ? products.filter((p) => p.is_featured)
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Navbar superior */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-amber-400 flex items-center justify-center shadow-sm group-hover:bg-amber-300 transition-colors">
              <ShoppingBag className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-slate-900">
                Ofertas<span className="text-blue-600">ML</span>
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-400 -mt-1">
                Catálogo Curado de Afiliados
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Enlaces directos a Mercado Libre
            </span>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Selección verificada y actualizada
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
              Los mejores productos recomendados en Mercado Libre
            </h1>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              Explora nuestra selección curada por categoría, compara precios de
              referencia y compra con total seguridad directamente en la tienda
              oficial.
            </p>
          </div>
        </div>
      </section>

      {/* Contenido principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {(categoriesError || productsError) && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p className="font-semibold">
              No se pudo cargar el catálogo desde la base de datos.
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
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-bold text-slate-900">
                Productos Destacados
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={`feat-${product.id}`} product={product} />
              ))}
            </div>
          </section>
        )}

        {/* Catálogo completo / Resultados */}
        <section className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">
              {query || categoryFilter
                ? "Resultados de búsqueda"
                : "Todos los productos"}
            </h2>
            <span className="text-xs font-semibold text-slate-500 bg-white border border-slate-200 px-3 py-1 rounded-full">
              {products.length}{" "}
              {products.length === 1 ? "producto" : "productos"}
            </span>
          </div>

          {products.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-lg mx-auto my-8">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                <SearchX className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">
                No encontramos productos
              </h3>
              <p className="text-sm text-slate-500 mb-5">
                Intenta con otros términos de búsqueda o limpia los filtros
                activos.
              </p>
              <Link
                href="/"
                className="inline-flex items-center justify-center px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-xl hover:bg-slate-800 transition-colors"
              >
                Ver todo el catálogo
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Footer profesional */}
      <footer className="bg-white border-t border-slate-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="max-w-2xl space-y-1">
            <p className="font-semibold text-slate-700">
              Aviso de transparencia y afiliación
            </p>
            <p>
              Este sitio participa en programas de afiliados de Mercado Libre.
              Los precios de referencia y la disponibilidad pueden cambiar en
              tiempo real dentro de Mercado Libre.
            </p>
          </div>
          <Link
            href="/admin"
            className="text-slate-600 hover:text-blue-600 font-semibold transition-colors shrink-0"
          >
            Panel de administración →
          </Link>
        </div>
      </footer>
    </div>
  );
}
