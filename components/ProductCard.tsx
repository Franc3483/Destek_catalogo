"use client";

import Link from "next/link";
import {
  ExternalLink,
  Sparkles,
  Tag,
  Package,
  Heart,
  Eye,
  ShoppingBag,
  ShieldCheck,
  Flag,
  CheckCircle2,
  ClipboardList,
  Store,
} from "lucide-react";
import {
  useStorefront,
  type StoreProduct,
} from "@/components/StorefrontProvider";
import { formatPrice } from "@/lib/format";
import { isOrderRequestProduct } from "@/lib/orders";
import { getStoreInfo } from "@/lib/stores";
import { SmartProductImage } from "@/components/SmartProductImage";

export interface ProductCardProps {
  product: StoreProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const {
    isFavorite,
    toggleFavorite,
    openQuickView,
    openReportModal,
    openOrderModal,
    isReported,
  } = useStorefront();
  const saved = isFavorite(product.id);
  const reported = isReported(product.id);
  const formattedPrice = formatPrice(product.price_ref, product.currency);
  const hasAffiliateUrl = Boolean(product.affiliate_url && product.affiliate_url.trim());
  const usesOrderForm = isOrderRequestProduct(product);
  const isOrderOnly = Boolean(usesOrderForm && !hasAffiliateUrl);
  const storeInfo = getStoreInfo(product.store_name, product.affiliate_url);
  const storeLabel =
    storeInfo.label && storeInfo.label !== "Sin definir"
      ? storeInfo.label
      : "tienda oficial";

  const primaryImage = product.image_url || product.image_url_2 || null;
  const secondaryImage =
    product.image_url && product.image_url_2 ? product.image_url_2 : null;

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-0.5 hover:border-slate-300 transition-all duration-300 overflow-hidden flex flex-col">
      {/* Imagen del producto */}
      <div className="relative aspect-square w-full bg-white border-b border-slate-100 overflow-hidden flex items-center justify-center p-5">
        <button
          type="button"
          onClick={() => openQuickView(product)}
          aria-label={`Ver detalles de ${product.title}`}
          className="relative w-full h-full flex items-center justify-center focus:outline-none"
        >
          {primaryImage ? (
            <>
              <SmartProductImage
                src={primaryImage}
                alt={product.title}
                loading="lazy"
                className={`max-h-full max-w-full object-contain transition-all duration-300 ${
                  secondaryImage
                    ? "group-hover:opacity-0"
                    : "group-hover:scale-105"
                }`}
              />
              {secondaryImage && (
                <SmartProductImage
                  src={secondaryImage}
                  alt={`${product.title} - foto 2`}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain absolute inset-0 m-auto opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"
                />
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-300 gap-2">
              <Package className="w-10 h-10 stroke-[1.5]" />
              <span className="text-xs font-medium text-slate-400">
                Sin imagen
              </span>
            </div>
          )}
        </button>

        {secondaryImage && (
          <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[10px] font-bold backdrop-blur-sm pointer-events-none">
            2 fotos
          </span>
        )}

        {/* Badges superiores */}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5 pointer-events-none">
          {product.badge_text && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide bg-amber-400 text-slate-950 rounded-full shadow-sm">
              <Tag className="w-3 h-3" />
              {product.badge_text}
            </span>
          )}
          {product.is_featured && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-900/90 text-amber-300 rounded-full backdrop-blur-sm shadow-sm">
              <Sparkles className="w-3 h-3" />
              Destacado
            </span>
          )}
        </div>

        {/* Botón Favorito */}
        <button
          type="button"
          onClick={() => toggleFavorite(product)}
          aria-label={saved ? "Quitar de favoritos" : "Guardar en favoritos"}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center border shadow-sm transition-all ${
            saved
              ? "bg-rose-50 border-rose-200 text-rose-500 scale-105"
              : "bg-white/90 border-slate-200 text-slate-400 hover:text-rose-500 hover:border-rose-200"
          }`}
        >
          <Heart className={`w-4 h-4 ${saved ? "fill-rose-500" : ""}`} />
        </button>

        {/* Botón Vista Rápida al hacer hover */}
        <button
          type="button"
          onClick={() => openQuickView(product)}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900/85 hover:bg-slate-900 text-white text-xs font-semibold backdrop-blur-sm shadow-md opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-200 whitespace-nowrap"
        >
          <Eye className="w-3.5 h-3.5" />
          Vista rápida
        </button>
      </div>

      {/* Contenido */}
      <div className="p-4 sm:p-5 flex flex-col flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md truncate max-w-[140px]">
            {product.categories?.name || "General"}
          </span>
          {isOrderOnly ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full">
              <ClipboardList className="w-3 h-3 shrink-0" />
              Bajo pedido
            </span>
          ) : (
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold border px-2 py-0.5 rounded-full max-w-[155px] truncate ${storeInfo.badgeClass}`}
            >
              <Store className="w-3 h-3 shrink-0" />
              <span className="truncate">{storeLabel}</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => openQuickView(product)}
          className="text-left text-slate-900 font-bold text-sm sm:text-base leading-snug mb-1.5 line-clamp-2 hover:text-blue-600 transition-colors"
        >
          {product.title}
        </button>

        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed mb-4 line-clamp-2">
          {product.short_description ||
            "Disponible para compra directa y envío seguro en tienda oficial."}
        </p>

        {/* Precio y CTA de compra */}
        <div className="mt-auto pt-3 border-t border-slate-100 flex flex-col gap-3">
          <div>
            {formattedPrice ? (
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {formattedPrice}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {product.currency || "MXN"}
                </span>
              </div>
            ) : (
              <span className="text-sm font-bold text-slate-800">
                Ver precio en tienda oficial
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium mt-0.5">
              {isOrderOnly ? (
                "Te cotizamos con envío antes de pagar"
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  Compra oficial en {storeLabel}
                </>
              )}
            </span>
          </div>

          {hasAffiliateUrl ? (
            <Link
              href={`/go/${product.slug}`}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-bold rounded-xl shadow-sm hover:shadow transition-all"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="truncate">Comprar en {storeLabel}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openOrderModal(product)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white text-sm font-bold rounded-xl shadow-sm hover:shadow transition-all"
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>Solicitar pedido / cotización</span>
            </button>
          )}

          {hasAffiliateUrl && usesOrderForm && (
            <button
              type="button"
              onClick={() => openOrderModal(product)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-teal-200 bg-teal-50/70 hover:bg-teal-100 text-teal-800 text-xs font-semibold transition-colors"
            >
              <ClipboardList className="w-3.5 h-3.5 shrink-0" />
              <span>Solicitar cotización / pedido</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => openReportModal(product)}
            className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
              reported
                ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                : "text-amber-800 bg-amber-50/70 border-amber-200 hover:bg-amber-100 hover:border-amber-300"
            }`}
          >
            {reported ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Reporte enviado</span>
              </>
            ) : (
              <>
                <Flag className="w-3.5 h-3.5 shrink-0" />
                <span>Reportar falla (link, precio o estado)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
