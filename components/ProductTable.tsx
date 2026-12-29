"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toggleProduct, deleteProduct } from "@/lib/actions/products";
import { buildOrderMailtoHref, getStoreInfo } from "@/lib/stores";
import { ExternalLink, Pencil, Trash2, Star, Package, AlertCircle, Store, Mail } from "lucide-react";

interface ProductRow {
  id: string;
  title: string;
  slug: string;
  image_url: string | null;
  affiliate_url: string;
  store_name?: string | null;
  contact_email?: string | null;
  price_ref: number | null;
  currency: string;
  is_active: boolean;
  is_featured: boolean;
  clicks_count: number;
  categories: { name: string | null } | null;
}

interface ProductTableProps {
  products: ProductRow[];
}

export default function ProductTable({ products }: ProductTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedStore, setSelectedStore] = useState<string>("__all__");

  const productsWithStore = useMemo(
    () =>
      products.map((p) => ({
        ...p,
        storeInfo: getStoreInfo(p.store_name, p.affiliate_url),
      })),
    [products]
  );

  const availableStores = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of productsWithStore) {
      counts.set(p.storeInfo.label, (counts.get(p.storeInfo.label) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [productsWithStore]);

  const filteredProducts =
    selectedStore === "__all__"
      ? productsWithStore
      : productsWithStore.filter((p) => p.storeInfo.label === selectedStore);

  const formatPrice = (p: ProductRow) => {
    if (p.price_ref === null) return "—";
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: p.currency || "MXN",
    }).format(p.price_ref);
  };

  function handleToggle(id: string, field: "is_active" | "is_featured") {
    setActionError(null);
    startTransition(async () => {
      const res = await toggleProduct(id, field);
      if (!res.success) {
        setActionError(res.error || "No se pudo actualizar el producto.");
        return;
      }
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    if (!confirm("¿Eliminar este producto permanentemente?")) return;
    setActionError(null);
    startTransition(async () => {
      const res = await deleteProduct(id);
      if (!res.success) {
        setActionError(res.error || "No se pudo eliminar el producto.");
        return;
      }
      router.refresh();
    });
  }

  if (products.length === 0) {
    return (
      <div className="p-12 text-center text-slate-500">
        <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <p className="text-sm font-medium text-slate-700">No hay productos aún</p>
        <p className="text-xs text-slate-400 mt-1">
          Haz clic en &ldquo;Nuevo producto&rdquo; para agregar el primero.
        </p>
      </div>
    );
  }

  return (
    <div className={`overflow-x-auto ${isPending ? "opacity-70 transition-opacity" : ""}`}>
      {actionError && (
        <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}
      {availableStores.length > 1 && (
        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
            <Store className="w-3.5 h-3.5" />
            Filtrar por tienda:
          </span>
          <button
            type="button"
            onClick={() => setSelectedStore("__all__")}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
              selectedStore === "__all__"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
            }`}
          >
            Todas ({products.length})
          </button>
          {availableStores.map(([storeLabel, count]) => (
            <button
              key={storeLabel}
              type="button"
              onClick={() => setSelectedStore(storeLabel)}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                selectedStore === storeLabel
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {storeLabel} ({count})
            </button>
          ))}
        </div>
      )}
      <table className="w-full text-sm text-left border-collapse">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
            <th className="py-3.5 px-4 font-semibold">Producto</th>
            <th className="py-3.5 px-4 font-semibold">Tienda</th>
            <th className="py-3.5 px-4 font-semibold">Categoría</th>
            <th className="py-3.5 px-4 font-semibold">Precio</th>
            <th className="py-3.5 px-4 font-semibold">Estado</th>
            <th className="py-3.5 px-4 font-semibold">Destacado</th>
            <th className="py-3.5 px-4 font-semibold text-right">Clics</th>
            <th className="py-3.5 px-4 font-semibold text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filteredProducts.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
              <td className="py-3.5 px-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.title}
                        className="w-full h-full object-contain p-0.5"
                      />
                    ) : (
                      <Package className="w-4 h-4 text-slate-300" />
                    )}
                  </div>
                  <div className="min-w-0 max-w-xs">
                    <p className="font-semibold text-slate-900 truncate">
                      {p.title}
                    </p>
                    <p className="text-xs text-slate-400 truncate">/go/{p.slug}</p>
                  </div>
                </div>
              </td>
              <td className="py-3.5 px-4 whitespace-nowrap">
                <div className="flex flex-col items-start gap-0.5">
                  <span
                    title={
                      p.storeInfo.isAutoDetected
                        ? "Detectada automáticamente desde el enlace"
                        : "Tienda asignada manualmente"
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${p.storeInfo.badgeClass}`}
                  >
                    <Store className="w-3 h-3 shrink-0" />
                    {p.storeInfo.label}
                  </span>
                  {p.contact_email ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-teal-700 truncate max-w-[180px] pl-1">
                      <Mail className="w-3 h-3 shrink-0" />
                      {p.contact_email}
                    </span>
                  ) : (
                    p.storeInfo.hostname && (
                      <span className="text-[11px] text-slate-400 truncate max-w-[160px] pl-1">
                        {p.storeInfo.hostname}
                      </span>
                    )
                  )}
                </div>
              </td>
              <td className="py-3.5 px-4">
                <span className="inline-block px-2.5 py-0.5 text-xs font-medium bg-slate-100 text-slate-700 rounded-md">
                  {p.categories?.name || "General"}
                </span>
              </td>
              <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                {formatPrice(p)}
              </td>
              <td className="py-3.5 px-4">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleToggle(p.id, "is_active")}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-full border transition-colors ${
                    p.is_active
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                      : "bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200"
                  }`}
                >
                  {p.is_active ? "Activo" : "Oculto"}
                </button>
              </td>
              <td className="py-3.5 px-4">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleToggle(p.id, "is_featured")}
                  title={p.is_featured ? "Quitar destacado" : "Destacar"}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border transition-colors ${
                    p.is_featured
                      ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                      : "bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Star
                    className={`w-3 h-3 ${
                      p.is_featured ? "fill-amber-400 text-amber-500" : ""
                    }`}
                  />
                  {p.is_featured ? "Sí" : "No"}
                </button>
              </td>
              <td className="py-3.5 px-4 text-right font-semibold text-slate-700">
                {Number(p.clicks_count || 0).toLocaleString("es-MX")}
              </td>
              <td className="py-3.5 px-4">
                <div className="flex items-center justify-end gap-2">
                  {p.affiliate_url ? (
                    <Link
                      href={`/go/${p.slug}`}
                      target="_blank"
                      title="Probar enlace de afiliado"
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  ) : (
                    p.contact_email && (
                      <a
                        href={buildOrderMailtoHref(p) || `mailto:${p.contact_email}`}
                        title={`Enviar correo a ${p.contact_email}`}
                        className="p-1.5 text-teal-600 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors"
                      >
                        <Mail className="w-4 h-4" />
                      </a>
                    )
                  )}
                  <Link
                    href={`/admin/products/${p.id}/edit`}
                    title="Editar"
                    className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(p.id)}
                    title="Eliminar"
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
