import { withReadFallback } from "@/lib/supabase/server";
import ProductTable from "@/components/ProductTable";
import CategoryManager from "@/components/CategoryManager";
import ReportsPanel, { type AdminReportItem } from "@/components/ReportsPanel";
import { parseReportReferer, REPORT_PREFIX } from "@/lib/actions/reports";
import Link from "next/link";
import { Package, CheckCircle2, Sparkles, MousePointerClick, Plus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [productsResult, categoriesResult, reportsResult] = await Promise.all([
    withReadFallback<any[]>((supabase) =>
      supabase
        .from("products")
        .select(
          "id, title, slug, image_url, price_ref, currency, is_active, is_featured, clicks_count, categories(name)"
        )
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false })
    ),
    withReadFallback<any[]>((supabase) =>
      supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true })
    ),
    withReadFallback<any[]>((supabase) =>
      supabase
        .from("click_events")
        .select("id, product_id, clicked_at, referer")
        .like("referer", `${REPORT_PREFIX}%`)
        .order("clicked_at", { ascending: false })
        .limit(50)
    ),
  ]);

  const products = productsResult.data || [];
  const categories = categoriesResult.data || [];
  const productMap = new Map(products.map((p) => [p.id, p]));
  const reports: AdminReportItem[] = (reportsResult.data || [])
    .map((row) => {
      const parsed = parseReportReferer(row.referer);
      const prod = productMap.get(row.product_id);
      if (!parsed || !prod) return null;
      return {
        id: row.id,
        product_id: row.product_id,
        product_title: prod.title,
        product_slug: prod.slug,
        reason: parsed.reason,
        note: parsed.note,
        created_at: row.clicked_at,
      };
    })
    .filter((item): item is AdminReportItem => item !== null);

  const totalCount = products.length;
  const activeCount = products.filter((p) => p.is_active).length;
  const featuredCount = products.filter((p) => p.is_featured).length;
  const totalClicks = products.reduce(
    (sum, p) => sum + Number(p.clicks_count || 0),
    0
  );

  const kpis = [
    {
      label: "Total productos",
      value: totalCount,
      icon: Package,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Productos activos",
      value: activeCount,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Destacados",
      value: featuredCount,
      icon: Sparkles,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "Clics totales",
      value: totalClicks.toLocaleString("es-MX"),
      icon: MousePointerClick,
      color: "text-purple-600 bg-purple-50",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Panel de Administración
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gestiona productos, enlaces de afiliado, categorías y rendimiento de clics.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nuevo producto
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {kpi.label}
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                  {kpi.value}
                </p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${kpi.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabla de productos */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Productos</h2>
            <p className="text-sm text-slate-500">
              Edita, destaca, activa/desactiva o elimina productos del catálogo.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full self-start sm:self-auto">
            {totalCount} registrados
          </span>
        </div>
        <ProductTable products={products} />
      </div>

      {/* Reportes de visitantes */}
      <ReportsPanel reports={reports} />

      {/* Gestor de categorías */}
      <CategoryManager categories={categories} />
    </div>
  );
}
