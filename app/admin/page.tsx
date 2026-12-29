import { withReadFallback } from "@/lib/supabase/server";
import ProductTable from "@/components/ProductTable";
import CategoryManager from "@/components/CategoryManager";
import ReportsPanel, { type AdminReportItem } from "@/components/ReportsPanel";
import OrdersPanel from "@/components/OrdersPanel";
import ClickLocationsPanel from "@/components/ClickLocationsPanel";
import { parseReportReferer, REPORT_PREFIX } from "@/lib/reports";
import { getStoreInfo } from "@/lib/stores";
import { summarizeClickLocations, type ClickGeoRow } from "@/lib/geo";
import type { AdminOrderRequest } from "@/lib/orders";
import Link from "next/link";
import { Package, CheckCircle2, MousePointerClick, Plus, Store, ClipboardList } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [productsResult, categoriesResult, reportsResult, ordersResult, geoResult] = await Promise.all([
    withReadFallback<any[]>((supabase) =>
      supabase
        .from("products")
        .select("*, categories(name)")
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
    withReadFallback<AdminOrderRequest[]>((supabase) =>
      supabase
        .from("order_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100)
    ),
    withReadFallback<ClickGeoRow[]>((supabase) =>
      supabase
        .from("click_events")
        .select("country, region, city, clicked_at")
        .or(`referer.is.null,referer.not.like.${REPORT_PREFIX}%`)
        .order("clicked_at", { ascending: false })
        .limit(500)
    ),
  ]);

  const products = productsResult.data || [];
  const categories = categoriesResult.data || [];
  const geoColumnsMissing = Boolean(
    geoResult.error &&
      /country|region|city|column .* does not exist|schema cache/i.test(
        geoResult.error.message
      )
  );
  const geoSummary = summarizeClickLocations(
    geoColumnsMissing ? [] : geoResult.data || []
  );
  const ordersTableMissing = Boolean(
    ordersResult.error &&
      /order_requests|relation .* does not exist|schema cache/i.test(
        ordersResult.error.message
      )
  );
  const orders = ordersTableMissing ? [] : ordersResult.data || [];
  const pendingOrdersCount = orders.filter((o) => o.status === "pending").length;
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
  const totalClicks = products.reduce(
    (sum, p) => sum + Number(p.clicks_count || 0),
    0
  );

  const storeSummaryMap = new Map<
    string,
    { label: string; badgeClass: string; count: number; clicks: number }
  >();
  for (const p of products) {
    const info = getStoreInfo(p.store_name, p.affiliate_url);
    const existing = storeSummaryMap.get(info.label);
    if (existing) {
      existing.count += 1;
      existing.clicks += Number(p.clicks_count || 0);
    } else {
      storeSummaryMap.set(info.label, {
        label: info.label,
        badgeClass: info.badgeClass,
        count: 1,
        clicks: Number(p.clicks_count || 0),
      });
    }
  }
  const storeSummaries = Array.from(storeSummaryMap.values()).sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label)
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
      label: "Pedidos pendientes",
      value: pendingOrdersCount,
      icon: ClipboardList,
      color: "text-teal-600 bg-teal-50",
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

      {/* Resumen por tienda / plataforma */}
      {storeSummaries.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <Store className="w-4.5 h-4.5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Tiendas de destino
                </h2>
                <p className="text-xs text-slate-500">
                  Identificación rápida de hacia qué tienda o vendedor dirigen tus enlaces de afiliado.
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full self-start sm:self-auto">
              {storeSummaries.length}{" "}
              {storeSummaries.length === 1 ? "tienda" : "tiendas"}
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {storeSummaries.map((store) => (
              <div
                key={store.label}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${store.badgeClass}`}
              >
                <Store className="w-3.5 h-3.5 shrink-0" />
                <span>{store.label}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-white/70 text-[11px] font-bold">
                  {store.count} {store.count === 1 ? "link" : "links"}
                </span>
                <span className="text-[11px] opacity-80">
                  · {store.clicks.toLocaleString("es-MX")} clics
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Solicitudes de pedido / cotización */}
      <OrdersPanel orders={orders} tableMissing={ordersTableMissing} />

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

      {/* Ubicación geográfica de los clics */}
      <ClickLocationsPanel
        summary={geoSummary}
        columnsMissing={geoColumnsMissing}
      />

      {/* Reportes de visitantes */}
      <ReportsPanel reports={reports} />

      {/* Gestor de categorías */}
      <CategoryManager categories={categories} />
    </div>
  );
}
