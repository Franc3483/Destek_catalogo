"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createProduct, updateProduct } from "@/lib/actions/products";
import {
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_TITLE_MAX_LENGTH,
} from "@/lib/validations";
import {
  importProductFromLink,
  searchMercadoLibreProducts,
  type ImportProductState,
  type SearchProductsState,
} from "@/lib/actions/mercadolibre";
import { matchCategorySlug } from "@/lib/category-match";
import {
  STORE_NAME_MAX_LENGTH,
  STORE_PRESETS,
  getStoreInfo,
  isIndependentStore,
} from "@/lib/stores";
import {
  compressImageFile,
  estimateDataUrlBytes,
  formatBytes,
  isImageDataUrl,
} from "@/lib/image-compress";
import {
  ArrowLeft,
  Image as ImageIcon,
  Save,
  AlertCircle,
  Sparkles,
  Loader2,
  Store,
  Upload,
  Trash2,
  Mail,
} from "lucide-react";

interface CategoryOption {
  id: string;
  name: string;
  slug?: string;
}

interface ProductData {
  id: string;
  title: string;
  category_id: string | null;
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
  const [imgError, setImgError] = useState(false);
  const [previewUrl2, setPreviewUrl2] = useState(product?.image_url_2 || "");
  const [imgError2, setImgError2] = useState(false);
  const [compressingSlot, setCompressingSlot] = useState<1 | 2 | null>(null);
  const [uploadStats, setUploadStats] = useState<{
    1?: string;
    2?: string;
  }>({});
  const [uploadError, setUploadError] = useState<{
    1?: string;
    2?: string;
  }>({});
  const [titleValue, setTitleValue] = useState(product?.title || "");
  const [descriptionValue, setDescriptionValue] = useState(
    product?.short_description || ""
  );
  const [priceValue, setPriceValue] = useState(
    product?.price_ref != null ? String(product.price_ref) : ""
  );
  const [currencyValue, setCurrencyValue] = useState(product?.currency || "MXN");
  const [affiliateUrlValue, setAffiliateUrlValue] = useState(
    product?.affiliate_url || ""
  );
  const [storeNameValue, setStoreNameValue] = useState(
    product?.store_name || ""
  );
  const [contactEmailValue, setContactEmailValue] = useState(
    product?.contact_email || ""
  );
  const previewStoreInfo = getStoreInfo(storeNameValue, affiliateUrlValue);
  const showContactEmail =
    isIndependentStore(storeNameValue) || Boolean(contactEmailValue.trim());
  const [categoryValue, setCategoryValue] = useState(product?.category_id || "");
  const [badgeValue, setBadgeValue] = useState(product?.badge_text || "");
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importState, setImportState] = useState<ImportProductState | null>(null);
  const [searchMode, setSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchState, setSearchState] = useState<SearchProductsState | null>(null);

  /** Rellena el formulario con los datos importados de Mercado Libre. */
  function applyImportedData(data: NonNullable<ImportProductState["data"]>) {
    if (data.title) setTitleValue(data.title);
    if (data.description) setDescriptionValue(data.description);
    if (data.image) {
      setImgError(false);
      setPreviewUrl(data.image);
    }
    if (data.price !== null && data.price !== undefined) {
      setPriceValue(String(data.price));
      setCurrencyValue(data.currency || "MXN");
    }
    if (data.permalink && !affiliateUrlValue.trim()) {
      setAffiliateUrlValue(data.permalink);
    }
    if (!storeNameValue.trim()) {
      setStoreNameValue("Mercado Libre");
    }
    if (data.badge && !badgeValue.trim()) {
      setBadgeValue(data.badge);
    }

    const slug = matchCategorySlug(data.categoryName);
    if (slug) {
      const found = categories.find((c) => c.slug === slug);
      if (found) setCategoryValue(found.id);
    }
  }

  async function handleImportLink(e: React.FormEvent) {
    e.preventDefault();
    setImporting(true);
    setImportState(null);

    const formData = new FormData();
    formData.set("product_url", importUrl);

    const result = await importProductFromLink(null, formData);

    setImporting(false);
    setImportState(result);

    if (result.success && result.data) {
      applyImportedData(result.data);
    } else if (result.titleHint && !titleValue.trim()) {
      setTitleValue(result.titleHint);
    }
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    setSearchState(null);

    const formData = new FormData();
    formData.set("query", searchQuery);

    const result = await searchMercadoLibreProducts(null, formData);

    setSearching(false);
    setSearchState(result);
  }

  async function applySearchHit(permalink: string) {
    setImporting(true);
    setImportState(null);

    const formData = new FormData();
    formData.set("product_url", permalink);

    const result = await importProductFromLink(null, formData);

    setImporting(false);
    setImportState(result);

    if (result.success && result.data) {
      applyImportedData(result.data);
      setSearchState(null);
    }
  }

  async function handleFileUpload(
    slot: 1 | 2,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setCompressingSlot(slot);
    setUploadError((prev) => ({ ...prev, [slot]: undefined }));

    try {
      const result = await compressImageFile(file);
      const savedPct =
        result.originalSize > 0
          ? Math.max(
              0,
              Math.round((1 - result.compressedSize / result.originalSize) * 100)
            )
          : 0;
      const summary = `${formatBytes(result.originalSize)} → ${formatBytes(
        result.compressedSize
      )} (${savedPct > 0 ? `-${savedPct}%, ` : ""}${result.width}×${result.height}px)`;

      if (slot === 1) {
        setImgError(false);
        setPreviewUrl(result.dataUrl);
      } else {
        setImgError2(false);
        setPreviewUrl2(result.dataUrl);
      }
      setUploadStats((prev) => ({ ...prev, [slot]: summary }));
    } catch (err) {
      setUploadError((prev) => ({
        ...prev,
        [slot]:
          err instanceof Error
            ? err.message
            : "No se pudo comprimir la imagen.",
      }));
    } finally {
      setCompressingSlot(null);
    }
  }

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

      <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-5 h-5 text-blue-600" />
          <h2 className="text-sm font-bold text-slate-900">
            Importar desde Mercado Libre
          </h2>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Pega el enlace del producto (también sirve un link de afiliado) y se
          rellenan el título, el precio, la imagen y la descripción. Si no
          tienes el enlace, búscalo por nombre.
        </p>

        <form
          onSubmit={handleImportLink}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="url"
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            placeholder="https://www.mercadolibre.com.mx/... o link de afiliado /sec/..."
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
          />
          <button
            type="submit"
            disabled={importing}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2 shrink-0"
          >
            {importing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {importing ? "Extrayendo..." : "Extraer datos"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setSearchMode(!searchMode);
            setSearchState(null);
          }}
          className="mt-3 text-xs font-semibold text-blue-700 hover:text-blue-900 transition-colors"
        >
          {searchMode
            ? "Prefiero pegar el enlace"
            : "No tengo el enlace del producto: buscar por nombre"}
        </button>

        {searchMode && (
          <form
            onSubmit={handleSearch}
            className="mt-3 flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Nombre del producto, por ejemplo: espejo led 115x35"
              className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
            />
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors shrink-0"
            >
              {searching ? "Buscando..." : "Buscar"}
            </button>
          </form>
        )}

        {searchState?.results && searchState.results.length > 0 && (
          <ul className="mt-3 space-y-2 max-h-64 overflow-y-auto">
            {searchState.results.map((hit) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onClick={() => applySearchHit(hit.permalink)}
                  disabled={importing}
                  className="w-full text-left flex items-center gap-3 p-2 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-colors disabled:opacity-60"
                >
                  {hit.image && (
                    <img
                      src={hit.image}
                      alt=""
                      className="w-10 h-10 object-contain rounded-lg border border-slate-100"
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-slate-800 line-clamp-2">
                      {hit.title}
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      {hit.price !== null
                        ? `${hit.currency} ${hit.price}`
                        : hit.id}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {searchState?.error && (
          <p className="mt-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {searchState.error}
          </p>
        )}

        {importState?.error && (
          <p className="mt-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {importState.error}
          </p>
        )}

        {importState?.needsCredentials && (
          <p className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Para completar precio, imagen y descripción hay que registrar una
            app gratis en developers.mercadolibre.com y definir
            MERCADOLIBRE_CLIENT_ID y MERCADOLIBRE_CLIENT_SECRET en Vercel.
          </p>
        )}

        {importState?.success && (
          <>
            <p className="mt-3 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              Datos importados: revisa el formulario y guarda el producto.
            </p>
            {importState.notes && importState.notes.length > 0 && (
              <ul className="mt-2 space-y-1">
                {importState.notes.map((note) => (
                  <li
                    key={note}
                    className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
                  >
                    {note}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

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
              value={categoryValue}
              onChange={(e) => setCategoryValue(e.target.value)}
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
                value={priceValue}
                onChange={(e) => setPriceValue(e.target.value)}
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
                value={currencyValue}
                onChange={(e) => setCurrencyValue(e.target.value)}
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

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              URL de afiliado (enlace de la tienda)
              {showContactEmail && contactEmailValue.trim() ? " (opcional si usas correo)" : " *"}
            </label>
            <input
              name="affiliate_url"
              type="url"
              required={!contactEmailValue.trim()}
              value={affiliateUrlValue}
              onChange={(e) => setAffiliateUrlValue(e.target.value)}
              placeholder={
                showContactEmail
                  ? "Opcional si el pedido se hace por correo (https://...)"
                  : "https://mercadolibre.com/sec/... o https://amzn.to/..."
              }
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Tienda / Plataforma de destino
            </label>
            <div className="space-y-2">
              <select
                aria-label="Seleccionar tienda"
                value={
                  STORE_PRESETS.includes(
                    storeNameValue as (typeof STORE_PRESETS)[number]
                  )
                    ? storeNameValue
                    : storeNameValue.trim()
                    ? "__custom__"
                    : ""
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "__custom__") return;
                  setStoreNameValue(val);
                }}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white"
              >
                <option value="">Detectar automáticamente según el enlace</option>
                {STORE_PRESETS.map((preset) => (
                  <option key={preset} value={preset}>
                    {preset}
                  </option>
                ))}
                {storeNameValue.trim() &&
                  !STORE_PRESETS.includes(
                    storeNameValue as (typeof STORE_PRESETS)[number]
                  ) && <option value="__custom__">Personalizada</option>}
              </select>
              <input
                name="store_name"
                type="text"
                maxLength={STORE_NAME_MAX_LENGTH}
                value={storeNameValue}
                onChange={(e) => setStoreNameValue(e.target.value)}
                placeholder="Ej. Amazon, Mercado Libre, o Vendedor independiente - Tienda López"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
              />
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Identificación actual:</span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 font-semibold rounded-full border ${previewStoreInfo.badgeClass}`}
                >
                  <Store className="w-3 h-3 shrink-0" />
                  {previewStoreInfo.label}
                </span>
                {previewStoreInfo.isAutoDetected && affiliateUrlValue.trim() && (
                  <span className="text-[11px] text-slate-400">
                    (automática)
                  </span>
                )}
              </div>
            </div>
          </div>

          {showContactEmail ? (
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-teal-900">
                <Mail className="w-4 h-4 text-teal-600 shrink-0" />
                Correo del proveedor / vendedor (opcional, referencia interna)
              </label>
              <p className="text-xs text-teal-800/80">
                Los clientes enviarán su solicitud de pedido desde la tienda y tú la verás en el panel de administración para cotizar envío y dar seguimiento. Este correo te sirve como referencia interna del vendedor.
              </p>
              <input
                name="contact_email"
                type="email"
                value={contactEmailValue}
                onChange={(e) => setContactEmailValue(e.target.value)}
                placeholder="pedidos@vendedor.com"
                className="w-full px-3.5 py-2.5 text-sm border border-teal-300 rounded-xl bg-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
              />
            </div>
          ) : (
            <input type="hidden" name="contact_email" value="" />
          )}
        </div>

        {/* Imágenes del producto (hasta 2: URL o foto comprimida en BD) */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <div>
              <h3 className="text-sm font-semibold text-slate-700">
                Imágenes del producto (hasta 2)
              </h3>
              <p className="text-xs text-slate-500">
                Pega un enlace externo o sube una foto desde tu equipo (se comprime automáticamente para guardarse ligera en la base de datos).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {([1, 2] as const).map((slot) => {
              const value = slot === 1 ? previewUrl : previewUrl2;
              const setValue = slot === 1 ? setPreviewUrl : setPreviewUrl2;
              const errorFlag = slot === 1 ? imgError : imgError2;
              const setErrorFlag = slot === 1 ? setImgError : setImgError2;
              const isDataUrl = isImageDataUrl(value);
              const isBusy = compressingSlot === slot;
              const fieldName = slot === 1 ? "image_url" : "image_url_2";

              return (
                <div
                  key={slot}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 flex flex-col"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      {slot === 1 ? "Imagen 1 · Principal" : "Imagen 2 · Opcional"}
                    </span>
                    {value.trim() && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                          isDataUrl
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}
                      >
                        {isDataUrl
                          ? `En BD · ${formatBytes(estimateDataUrlBytes(value))}`
                          : "Enlace URL"}
                      </span>
                    )}
                  </div>

                  {/* Vista previa */}
                  <div className="border border-slate-200 rounded-xl bg-white p-2.5 flex flex-col items-center justify-center h-36 overflow-hidden">
                    {value.trim() && !errorFlag ? (
                      <img
                        key={value.slice(0, 64) + value.length}
                        src={value.trim()}
                        alt={`Vista previa imagen ${slot}`}
                        referrerPolicy="no-referrer"
                        className="max-h-full max-w-full object-contain rounded"
                        onError={() => setErrorFlag(true)}
                      />
                    ) : errorFlag ? (
                      <div className="flex flex-col items-center text-amber-600 gap-1 text-center px-2">
                        <ImageIcon className="w-6 h-6 stroke-[1.5]" />
                        <span className="text-[11px] font-medium">
                          No se pudo cargar la vista previa.
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-slate-400 gap-1">
                        <ImageIcon className="w-7 h-7 stroke-[1.5]" />
                        <span className="text-xs">Sin imagen {slot}</span>
                      </div>
                    )}
                  </div>

                  {/* Input real que se envía en FormData */}
                  <input type="hidden" name={fieldName} value={value} />

                  {/* Input visible solo cuando no es data URL */}
                  {!isDataUrl ? (
                    <input
                      type="url"
                      value={value}
                      onChange={(e) => {
                        setErrorFlag(false);
                        setUploadStats((prev) => ({ ...prev, [slot]: undefined }));
                        setUploadError((prev) => ({ ...prev, [slot]: undefined }));
                        setValue(e.target.value);
                      }}
                      placeholder="https://... (o sube una foto abajo)"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                    />
                  ) : (
                    <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800">
                      <span className="font-semibold">Foto comprimida lista para guardar en la BD.</span>
                      {uploadStats[slot] && (
                        <span className="block text-emerald-700 mt-0.5">
                          {uploadStats[slot]}
                        </span>
                      )}
                    </div>
                  )}

                  {uploadError[slot] && (
                    <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                      {uploadError[slot]}
                    </p>
                  )}

                  {/* Botones de acción */}
                  <div className="flex items-center gap-2 mt-auto">
                    <label
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer transition-colors ${
                        isBusy ? "opacity-60 pointer-events-none" : ""
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      {isBusy
                        ? "Comprimiendo..."
                        : isDataUrl
                        ? "Cambiar foto"
                        : "Subir foto"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(slot, e)}
                        className="sr-only"
                      />
                    </label>
                    {value.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setValue("");
                          setErrorFlag(false);
                          setUploadStats((prev) => ({ ...prev, [slot]: undefined }));
                          setUploadError((prev) => ({ ...prev, [slot]: undefined }));
                        }}
                        title="Quitar imagen"
                        className="p-2 rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Etiqueta / Badge (opcional)
            </label>
            <input
              name="badge_text"
              value={badgeValue}
              onChange={(e) => setBadgeValue(e.target.value)}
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
