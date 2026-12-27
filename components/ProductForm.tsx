"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createProduct, updateProduct } from "@/lib/actions/products";
import {
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_TITLE_MAX_LENGTH,
} from "@/lib/validations";
import { ArrowLeft, Image as ImageIcon, Save, AlertCircle } from "lucide-react";

interface CategoryOption {
  id: string;
  name: string;
}

interface ProductData {
  id: string;
  title: string;
  category_id: string | null;
  short_description: string | null;
  price_ref: number | null;
  currency: string;
  image_url: string | null;
  affiliate_url: string;
  badge_text: string | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
}

interface ProductFormProps {
  categories: CategoryOption[];
  product?: ProductData;
}

export function ProductForm({ categories, product }: ProductFormProps) {
  const isEditing = Boolean(product);
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState(product?.image_url || "");
  const [titleValue, setTitleValue] = useState(product?.title || "");
  const [descriptionValue, setDescriptionValue] = useState(
    product?.short_description || ""
  );

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);

    const result = isEditing && product
      ? await updateProduct(product.id, null, formData)
      : await createProduct(null, formData);

    setLoading(false);

    if (!result.success) {
      setError(result.error || "Ocurrió un error al guardar el producto.");
      return;
    }

    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver al panel
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {isEditing ? "Editar producto" : "Nuevo producto"}
          </h1>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit(new FormData(e.currentTarget));
        }}
        className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6"
        noValidate
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="col-span-full">
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Título del producto *
            </label>
            <input
              name="title"
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              maxLength={PRODUCT_TITLE_MAX_LENGTH}
              required
              placeholder="Ej. Audífonos Sony WH-1000XM5 Inalámbricos"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
            />
            <p className="mt-1 text-right text-xs text-slate-400">
              {titleValue.length} / {PRODUCT_TITLE_MAX_LENGTH} caracteres
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Categoría
            </label>
            <select
              name="category_id"
              defaultValue={product?.category_id || ""}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white"
            >
              <option value="">Sin categoría</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Precio referencia
              </label>
              <input
                name="price_ref"
                type="number"
                step="0.01"
                min="0"
                defaultValue={product?.price_ref ?? ""}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Moneda
              </label>
              <select
                name="currency"
                defaultValue={product?.currency || "MXN"}
                className="w-full px-2.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white"
              >
                <option value="MXN">MXN</option>
                <option value="ARS">ARS</option>
                <option value="COP">COP</option>
                <option value="CLP">CLP</option>
                <option value="USD">USD</option>
                <option value="BRL">BRL</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Descripción corta
          </label>
          <textarea
            name="short_description"
            rows={3}
            maxLength={PRODUCT_DESCRIPTION_MAX_LENGTH}
            value={descriptionValue}
            onChange={(e) => setDescriptionValue(e.target.value)}
            placeholder="Resumen breve de beneficios o características principales..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
          />
          <p className="mt-1 text-right text-xs text-slate-400">
            {descriptionValue.length} / {PRODUCT_DESCRIPTION_MAX_LENGTH} caracteres
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                URL de afiliado (Mercado Libre) *
              </label>
              <input
                name="affiliate_url"
                type="url"
                required
                defaultValue={product?.affiliate_url || ""}
                placeholder="https://mercadolibre.com/sec/..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                URL de imagen
              </label>
              <input
                name="image_url"
                type="url"
                value={previewUrl}
                onChange={(e) => setPreviewUrl(e.target.value)}
                placeholder="https://http2.mlstatic.com/..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          {/* Vista previa de imagen */}
          <div className="border border-slate-200 rounded-xl bg-slate-50 p-3 flex flex-col items-center justify-center h-40">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Vista previa"
                className="max-h-full max-w-full object-contain rounded"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <div className="flex flex-col items-center text-slate-400 gap-1.5">
                <ImageIcon className="w-8 h-8 stroke-[1.5]" />
                <span className="text-xs">Vista previa de imagen</span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Etiqueta / Badge (opcional)
            </label>
            <input
              name="badge_text"
              defaultValue={product?.badge_text || ""}
              placeholder="Ej. Oferta, Más vendido, -20%"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Orden de aparición
            </label>
            <input
              name="sort_order"
              type="number"
              min="0"
              defaultValue={product?.sort_order ?? 0}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2 border-t border-slate-100">
          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              name="is_active"
              type="checkbox"
              defaultChecked={product ? product.is_active : true}
              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-slate-700">
              Producto activo (visible en catálogo)
            </span>
          </label>

          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              name="is_featured"
              type="checkbox"
              defaultChecked={product ? product.is_featured : false}
              className="w-4 h-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500"
            />
            <span className="text-sm font-medium text-slate-700">
              Destacar en portada
            </span>
          </label>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <Link
            href="/admin"
            className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm disabled:opacity-50 transition-colors"
          >
            <Save className="w-4 h-4" />
            {loading
              ? "Guardando..."
              : isEditing
              ? "Guardar cambios"
              : "Crear producto"}
          </button>
        </div>
      </form>
    </div>
  );
}
