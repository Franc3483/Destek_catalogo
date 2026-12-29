"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import {
  X,
  Heart,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  Truck,
  CreditCard,
  Package,
  Trash2,
  Tag,
  Flag,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Mail,
  ClipboardList,
  Store,
} from "lucide-react";
import { submitProductReport } from "@/lib/actions/reports";
import { submitOrderRequest } from "@/lib/actions/orders";
import type { ReportReason } from "@/lib/reports";
import { isOrderRequestProduct } from "@/lib/orders";
import { getStoreInfo } from "@/lib/stores";

export interface StoreProduct {
  id: string;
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
  is_featured?: boolean;
  categories: { name: string | null } | null;
}

interface StorefrontContextValue {
  favorites: StoreProduct[];
  isFavorite: (id: string) => boolean;
  toggleFavorite: (product: StoreProduct) => void;
  removeFavorite: (id: string) => void;
  openFavorites: () => void;
  openQuickView: (product: StoreProduct) => void;
  openReportModal: (product: StoreProduct) => void;
  openOrderModal: (product: StoreProduct) => void;
  isReported: (id: string) => boolean;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

const STORAGE_KEY = "ofertasml_favorites_v1";

import { formatPrice } from "@/lib/format";
import { SmartProductImage } from "@/components/SmartProductImage";

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used within StorefrontProvider");
  }
  return ctx;
}

export function StorefrontProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [favorites, setFavorites] = useState<StoreProduct[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<StoreProduct | null>(
    null
  );
  const [quickViewImgError, setQuickViewImgError] = useState(false);
  const [quickViewImgIdx, setQuickViewImgIdx] = useState(0);
  const [reportProduct, setReportProduct] = useState<StoreProduct | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>("link_error");
  const [reportNote, setReportNote] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [reportedIds, setReportedIds] = useState<string[]>([]);
  const [orderProduct, setOrderProduct] = useState<StoreProduct | null>(null);
  const [orderName, setOrderName] = useState("");
  const [orderEmail, setOrderEmail] = useState("");
  const [orderPhone, setOrderPhone] = useState("");
  const [orderQty, setOrderQty] = useState(1);
  const [orderZone, setOrderZone] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSuccessId, setOrderSuccessId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setFavorites(parsed);
        }
      }
    } catch {
      // Ignorar errores de almacenamiento local
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignorar errores de cuota
    }
  }, [favorites, hydrated]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setQuickViewProduct(null);
        setIsDrawerOpen(false);
        setReportProduct(null);
        setOrderProduct(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function isFavorite(id: string) {
    return favorites.some((item) => item.id === id);
  }

  function toggleFavorite(product: StoreProduct) {
    setFavorites((prev) => {
      if (prev.some((item) => item.id === product.id)) {
        return prev.filter((item) => item.id !== product.id);
      }
      return [product, ...prev];
    });
  }

  function removeFavorite(id: string) {
    setFavorites((prev) => prev.filter((item) => item.id !== id));
  }

  function openReportModal(product: StoreProduct) {
    setReportProduct(product);
    setReportReason("link_error");
    setReportNote("");
    setReportError(null);
    setReportSuccess(false);
  }

  function openOrderModal(product: StoreProduct) {
    setOrderProduct(product);
    setOrderName("");
    setOrderEmail("");
    setOrderPhone("");
    setOrderQty(1);
    setOrderZone("");
    setOrderNotes("");
    setOrderError(null);
    setOrderSuccessId(null);
  }

  async function handleOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!orderProduct) return;
    setOrderError(null);
    setOrderSubmitting(true);

    const res = await submitOrderRequest({
      productId: orderProduct.id,
      customerName: orderName,
      customerEmail: orderEmail,
      customerPhone: orderPhone,
      quantity: orderQty,
      shippingZone: orderZone,
      notes: orderNotes,
    });

    setOrderSubmitting(false);
    if (!res.success) {
      setOrderError(res.error || "No se pudo enviar tu solicitud.");
      return;
    }

    setOrderSuccessId(res.orderId || "ok");
  }

  function isReported(id: string) {
    return reportedIds.includes(id);
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reportProduct) return;
    setReportError(null);
    setReportSubmitting(true);

    const res = await submitProductReport(
      reportProduct.id,
      reportReason,
      reportNote
    );

    setReportSubmitting(false);
    if (!res.success) {
      setReportError(res.error || "No se pudo enviar el reporte.");
      return;
    }

    setReportedIds((prev) =>
      prev.includes(reportProduct.id) ? prev : [...prev, reportProduct.id]
    );
    setReportSuccess(true);
  }

  const quickViewPrice = quickViewProduct
    ? formatPrice(quickViewProduct.price_ref, quickViewProduct.currency)
    : null;
  const quickViewImages = quickViewProduct
    ? [quickViewProduct.image_url, quickViewProduct.image_url_2].filter(
        (u): u is string => Boolean(u && u.trim())
      )
    : [];
  const activeQuickViewImage =
    quickViewImages[quickViewImgIdx] || quickViewImages[0] || null;
  const quickViewHasUrl = Boolean(
    quickViewProduct?.affiliate_url && quickViewProduct.affiliate_url.trim()
  );
  const quickViewUsesOrderForm = quickViewProduct
    ? isOrderRequestProduct(quickViewProduct)
    : false;
  const quickViewOrderOnly = Boolean(quickViewUsesOrderForm && !quickViewHasUrl);
  const quickViewStoreInfo = quickViewProduct
    ? getStoreInfo(quickViewProduct.store_name, quickViewProduct.affiliate_url)
    : null;
  const quickViewStoreLabel =
    quickViewStoreInfo?.label && quickViewStoreInfo.label !== "Sin definir"
      ? quickViewStoreInfo.label
      : "tienda oficial";

  return (
    <StorefrontContext.Provider
      value={{
        favorites,
        isFavorite,
        toggleFavorite,
        removeFavorite,
        openFavorites: () => setIsDrawerOpen(true),
        openQuickView: (product) => {
          setQuickViewImgError(false);
          setQuickViewImgIdx(0);
          setQuickViewProduct(product);
        },
        openReportModal,
        openOrderModal,
        isReported,
      }}
    >
      {children}

      {/* Modal de Vista Rápida del Producto */}
      {quickViewProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setQuickViewProduct(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="quickview-title"
        >
          <div
            className="relative w-full max-w-4xl h-[90vh] sm:h-[85vh] max-h-[700px] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col md:flex-row overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              aria-label="Cerrar vista rápida"
              className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 transition-colors shadow-sm"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Imagen centrada y autoajustada */}
            <div className="w-full md:w-1/2 h-[38%] md:h-full bg-slate-50 p-4 sm:p-6 flex flex-col items-center justify-center gap-3 relative border-b md:border-b-0 md:border-r border-slate-100 shrink-0 overflow-hidden">
              {quickViewProduct.badge_text && (
                <span className="absolute top-4 left-4 z-10 inline-flex items-center gap-1 px-3 py-1 text-xs font-bold uppercase tracking-wide bg-amber-400 text-slate-950 rounded-full shadow-sm">
                  <Tag className="w-3 h-3" />
                  {quickViewProduct.badge_text}
                </span>
              )}
              <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
                {activeQuickViewImage && !quickViewImgError ? (
                  <SmartProductImage
                    key={activeQuickViewImage}
                    src={activeQuickViewImage}
                    alt={quickViewProduct.title}
                    onError={() => setQuickViewImgError(true)}
                    className="max-h-full max-w-full w-auto h-auto object-contain m-auto block"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-300 gap-2">
                    <Package className="w-12 h-12" />
                    <span className="text-xs text-slate-400">
                      Imagen no disponible
                    </span>
                  </div>
                )}
              </div>
              {quickViewImages.length > 1 && (
                <div className="flex items-center justify-center gap-2 shrink-0">
                  {quickViewImages.map((imgUrl, idx) => (
                    <button
                      key={`${idx}-${imgUrl.slice(0, 24)}`}
                      type="button"
                      onClick={() => {
                        setQuickViewImgError(false);
                        setQuickViewImgIdx(idx);
                      }}
                      aria-label={`Ver imagen ${idx + 1}`}
                      className={`w-12 h-12 rounded-xl bg-white p-1 border-2 overflow-hidden transition-all ${
                        quickViewImgIdx === idx
                          ? "border-blue-600 shadow-sm scale-105"
                          : "border-slate-200 opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Detalles con barra de desplazamiento vertical automática */}
            <div className="w-full md:w-1/2 h-[62%] md:h-full overflow-y-auto p-5 sm:p-7 flex flex-col">
              <div className="flex flex-wrap items-center gap-2 mb-2 pr-8">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md">
                  {quickViewProduct.categories?.name || "General"}
                </span>
                {quickViewOrderOnly ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-md">
                    <ClipboardList className="w-3.5 h-3.5 shrink-0" />
                    Bajo pedido · {quickViewStoreLabel}
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold border px-2.5 py-1 rounded-md ${
                      quickViewStoreInfo?.badgeClass ||
                      "text-emerald-700 bg-emerald-50 border-emerald-200"
                    }`}
                  >
                    <Store className="w-3.5 h-3.5 shrink-0" />
                    Tienda oficial: {quickViewStoreLabel}
                  </span>
                )}
              </div>

              <h2
                id="quickview-title"
                className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug mb-3 break-words"
              >
                {quickViewProduct.title}
              </h2>

              <div className="mb-4 pb-4 border-b border-slate-100">
                {quickViewPrice ? (
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                      {quickViewPrice}
                    </span>
                    <span className="text-xs font-semibold text-slate-400">
                      {quickViewProduct.currency || "MXN"}
                    </span>
                  </div>
                ) : (
                  <span className="text-base font-bold text-slate-800">
                    Consultar precio en tienda oficial
                  </span>
                )}
                <p className="text-xs text-slate-400 mt-1">
                  {quickViewOrderOnly
                    ? "Precio de referencia. Se cotiza con envío antes de pagar."
                    : `Precio de referencia sujeto a cambios en ${quickViewStoreLabel}.`}
                </p>
              </div>

              <div className="text-sm text-slate-600 leading-relaxed mb-5 whitespace-pre-line break-words">
                {quickViewProduct.short_description ||
                  "Producto seleccionado disponible para compra inmediata en tienda oficial."}
              </div>

              {/* Garantías / contacto directo */}
              {quickViewOrderOnly ? (
                <div className="bg-teal-50/80 rounded-2xl p-3.5 space-y-1.5 mb-6 border border-teal-200 text-xs text-teal-900">
                  <div className="flex items-center gap-2 font-semibold">
                    <ClipboardList className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>Pedido bajo cotización (sin pago en la página)</span>
                  </div>
                  <p className="text-teal-800/90">
                    Envía tu solicitud con tu correo o teléfono. Revisaremos
                    disponibilidad y te contactaremos con el presupuesto total y
                    costo de envío antes de cualquier pago.
                  </p>
                </div>
              ) : (
                <div className="bg-slate-50 rounded-2xl p-3.5 space-y-2 mb-6 border border-slate-100 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      <strong>Compra Protegida:</strong> finalizas tu pago directo
                      en <strong>{quickViewStoreLabel}</strong>.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>
                      Revisa opciones de envío gratis o Full en la publicación.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Múltiples métodos de pago y meses sin intereses según
                      publicación.
                    </span>
                  </div>
                </div>
              )}

              {/* Acciones */}
              <div className="mt-auto flex items-center gap-3">
                {quickViewHasUrl ? (
                  <Link
                    href={`/go/${quickViewProduct.slug}`}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-bold rounded-xl shadow-md hover:shadow-lg transition-all"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Comprar en {quickViewStoreLabel}</span>
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const target = quickViewProduct;
                      setQuickViewProduct(null);
                      openOrderModal(target);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white text-sm font-bold rounded-xl shadow-md hover:shadow-lg transition-all"
                  >
                    <ClipboardList className="w-4 h-4" />
                    <span>Solicitar pedido / cotización</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => toggleFavorite(quickViewProduct)}
                  aria-label={
                    isFavorite(quickViewProduct.id)
                      ? "Quitar de favoritos"
                      : "Guardar en favoritos"
                  }
                  className={`p-3.5 rounded-xl border transition-colors ${
                    isFavorite(quickViewProduct.id)
                      ? "bg-rose-50 border-rose-200 text-rose-600"
                      : "bg-white border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200"
                  }`}
                >
                  <Heart
                    className={`w-5 h-5 ${
                      isFavorite(quickViewProduct.id) ? "fill-rose-500" : ""
                    }`}
                  />
                </button>
              </div>

              {quickViewHasUrl && quickViewUsesOrderForm && (
                <button
                  type="button"
                  onClick={() => {
                    const target = quickViewProduct;
                    setQuickViewProduct(null);
                    openOrderModal(target);
                  }}
                  className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-teal-200 bg-teal-50/70 hover:bg-teal-100 text-xs font-semibold text-teal-800 transition-colors"
                >
                  <ClipboardList className="w-3.5 h-3.5 shrink-0" />
                  <span>Solicitar cotización / seguimiento de pedido</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const target = quickViewProduct;
                  setQuickViewProduct(null);
                  openReportModal(target);
                }}
                className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100 hover:border-amber-300 text-xs font-semibold text-amber-800 transition-colors"
              >
                <Flag className="w-3.5 h-3.5 shrink-0" />
                {isReported(quickViewProduct.id)
                  ? "Reporte enviado"
                  : "Reportar falla (link, precio o estado)"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawer lateral de Favoritos */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm"
          onClick={() => setIsDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Productos guardados"
        >
          <div
            className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                  <Heart className="w-4 h-4 fill-rose-500" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 text-base">
                    Tus Favoritos
                  </h2>
                  <p className="text-xs text-slate-500">
                    {favorites.length}{" "}
                    {favorites.length === 1
                      ? "producto guardado"
                      : "productos guardados"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Cerrar favoritos"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {favorites.length === 0 ? (
                <div className="text-center py-16 px-4">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                    <Heart className="w-6 h-6" />
                  </div>
                  <p className="font-bold text-slate-800 text-sm mb-1">
                    Tu lista de favoritos está vacía
                  </p>
                  <p className="text-xs text-slate-500">
                    Toca el corazón en cualquier producto para guardarlo aquí y
                    comprarlo después en tienda oficial.
                  </p>
                </div>
              ) : (
                favorites.map((item) => {
                  const price = formatPrice(item.price_ref, item.currency);
                  const itemStore = getStoreInfo(item.store_name, item.affiliate_url);
                  const itemStoreLabel =
                    itemStore.label && itemStore.label !== "Sin definir"
                      ? itemStore.label
                      : "tienda";
                  return (
                    <div
                      key={item.id}
                      className="flex gap-3.5 p-3 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-colors"
                    >
                      <div className="w-20 h-20 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center p-2 shrink-0">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <Package className="w-6 h-6 text-slate-300" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col">
                        <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-sm font-extrabold text-slate-900 mt-1">
                          {price || `Ver precio en ${itemStoreLabel}`}
                        </p>
                        <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                          {item.affiliate_url && item.affiliate_url.trim() ? (
                            <Link
                              href={`/go/${item.slug}`}
                              target="_blank"
                              rel="noopener noreferrer sponsored"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors max-w-[190px]"
                            >
                              <span className="truncate">Comprar en {itemStoreLabel}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setIsDrawerOpen(false);
                                openOrderModal(item);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition-colors"
                            >
                              <ClipboardList className="w-3 h-3" />
                              <span>Solicitar pedido</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeFavorite(item.id)}
                            aria-label="Quitar de favoritos"
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {favorites.length > 0 && (
              <div className="p-4 border-t border-slate-200 bg-slate-50 text-xs text-slate-500 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Cada compra se completa directamente en el sitio oficial de la
                  tienda.
                </span>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Modal de solicitud de pedido / cotización (vendedor independiente) */}
      {orderProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setOrderProduct(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-modal-title"
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOrderProduct(null)}
              aria-label="Cerrar solicitud de pedido"
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4 pr-8">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="order-modal-title"
                  className="font-bold text-slate-900 text-base"
                >
                  Solicitar pedido / cotización
                </h2>
                <p className="text-xs text-slate-500 line-clamp-1">
                  {orderProduct.title}
                </p>
              </div>
            </div>

            {orderSuccessId ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="font-bold text-slate-900 text-base">
                  ¡Solicitud enviada!
                </p>
                {orderSuccessId !== "ok" && (
                  <p className="text-xs font-mono text-slate-500">
                    Folio: #{orderSuccessId.slice(0, 8)}
                  </p>
                )}
                <p className="text-xs sm:text-sm text-slate-600 max-w-sm mx-auto leading-relaxed">
                  No se realizó ningún cargo en la página. Revisaremos tu
                  solicitud y te contactaremos por correo o teléfono con la
                  disponibilidad, costo de envío y presupuesto final.
                </p>
                <button
                  type="button"
                  onClick={() => setOrderProduct(null)}
                  className="mt-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors"
                >
                  Entendido
                </button>
              </div>
            ) : (
              <form onSubmit={handleOrderSubmit} className="space-y-4">
                <div className="rounded-xl bg-teal-50/70 border border-teal-200 px-3.5 py-2.5 text-xs text-teal-900 flex items-start gap-2">
                  <Mail className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Sin pago en línea.</strong> Al enviar tu solicitud
                    te contactaremos para enviarte el presupuesto con costo de
                    envío y dar seguimiento a tu pedido.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderName}
                    onChange={(e) => setOrderName(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      value={orderEmail}
                      onChange={(e) => setOrderEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Teléfono / WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={orderPhone}
                      onChange={(e) => setOrderPhone(e.target.value)}
                      placeholder="Ej. 55 1234 5678"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 -mt-2">
                  Deja al menos un correo electrónico o un teléfono para poder
                  contactarte.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Cantidad
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={orderQty}
                      onChange={(e) =>
                        setOrderQty(Math.max(1, parseInt(e.target.value, 10) || 1))
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ciudad / C.P. para envío (opcional)
                    </label>
                    <input
                      type="text"
                      maxLength={150}
                      value={orderZone}
                      onChange={(e) => setOrderZone(e.target.value)}
                      placeholder="Ej. Guadalajara, CP 44100"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Comentarios o dudas (opcional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Color, medida, urgencia o cualquier detalle..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                  />
                </div>

                {orderError && (
                  <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {orderError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setOrderProduct(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={orderSubmitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-bold transition-colors"
                  >
                    {orderSubmitting && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    Enviar solicitud de pedido
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal para reportar enlace, precio o disponibilidad */}
      {reportProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setReportProduct(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setReportProduct(null)}
              aria-label="Cerrar reporte"
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4 pr-8">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2
                  id="report-modal-title"
                  className="font-bold text-slate-900 text-base"
                >
                  Reportar problema
                </h2>
                <p className="text-xs text-slate-500 line-clamp-1">
                  {reportProduct.title}
                </p>
              </div>
            </div>

            {reportSuccess ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="font-bold text-slate-900 text-sm">
                  ¡Gracias por avisarnos!
                </p>
                <p className="text-xs text-slate-500">
                  Tu reporte fue enviado al administrador para revisar el enlace
                  o actualizar la publicación.
                </p>
                <button
                  type="button"
                  onClick={() => setReportProduct(null)}
                  className="mt-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors"
                >
                  Cerrar
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    ¿Qué problema encontraste?
                  </p>
                  {[
                    {
                      value: "link_error" as const,
                      label: "El enlace tiene error o no abre",
                    },
                    {
                      value: "price_changed" as const,
                      label: "El precio ha cambiado en la tienda oficial",
                    },
                    {
                      value: "inactive" as const,
                      label: "La publicación ya no está activa / sin stock",
                    },
                  ].map((option) => (
                    <label
                      key={option.value}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                        reportReason === option.value
                          ? "border-blue-500 bg-blue-50/60 text-slate-900"
                          : "border-slate-200 hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name="reportReason"
                        value={option.value}
                        checked={reportReason === option.value}
                        onChange={() => setReportReason(option.value)}
                        className="accent-blue-600"
                      />
                      <span className="text-xs sm:text-sm font-medium">
                        {option.label}
                      </span>
                    </label>
                  ))}
                </div>

                <div>
                  <label
                    htmlFor="report-note"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Detalle adicional (opcional)
                  </label>
                  <textarea
                    id="report-note"
                    rows={2}
                    maxLength={200}
                    value={reportNote}
                    onChange={(e) => setReportNote(e.target.value)}
                    placeholder="Ej. Ahora cuesta $1,299 o marca publicación pausada..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                {reportError && (
                  <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {reportError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setReportProduct(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={reportSubmitting}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold transition-colors"
                  >
                    {reportSubmitting && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    Enviar reporte
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </StorefrontContext.Provider>
  );
}
