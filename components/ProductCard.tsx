import Link from "next/link";
import { ExternalLink, Sparkles, Tag, Package } from "lucide-react";

export interface ProductCardProps {
  product: {
    id: string;
    title: string;
    slug: string;
    short_description: string | null;
    price_ref: number | null;
    currency: string;
    image_url: string | null;
    affiliate_url: string;
    badge_text: string | null;
    is_featured?: boolean;
    categories: { name: string | null } | null;
  };
}

export function ProductCard({ product }: ProductCardProps) {
  const formattedPrice =
    product.price_ref !== null
      ? new Intl.NumberFormat("es-MX", {
          style: "currency",
          currency: product.currency || "MXN",
          maximumFractionDigits: 2,
        }).format(product.price_ref)
      : null;

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:border-slate-300/80 transition-all duration-300 overflow-hidden flex flex-col">
      {/* Imagen del producto */}
      <Link
        href={`/go/${product.slug}`}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="relative aspect-[4/3] w-full bg-white border-b border-slate-100 overflow-hidden flex items-center justify-center p-4"
      >
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.title}
            loading="lazy"
            className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-300 gap-2">
            <Package className="w-10 h-10 stroke-[1.5]" />
            <span className="text-xs font-medium text-slate-400">Sin imagen</span>
          </div>
        )}

        {/* Badges flotantes */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
          {product.badge_text ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide bg-amber-400 text-slate-950 rounded-full shadow-sm">
              <Tag className="w-3 h-3" />
              {product.badge_text}
            </span>
          ) : (
            <span />
          )}

          {product.is_featured && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-900/90 text-amber-300 rounded-full backdrop-blur-sm shadow-sm">
              <Sparkles className="w-3 h-3" />
              Destacado
            </span>
          )}
        </div>
      </Link>

      {/* Contenido */}
      <div className="p-5 flex flex-col flex-1">
        <div className="mb-2">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-md">
            {product.categories?.name || "General"}
          </span>
        </div>

        <Link
          href={`/go/${product.slug}`}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="text-slate-900 font-bold text-base leading-snug mb-1.5 line-clamp-2 group-hover:text-blue-600 transition-colors"
        >
          {product.title}
        </Link>

        <p className="text-sm text-slate-500 leading-relaxed mb-4 line-clamp-2">
          {product.short_description || "Producto recomendado disponible en Mercado Libre."}
        </p>

        {/* Precio y CTA */}
        <div className="mt-auto pt-4 border-t border-slate-100 flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="block text-[11px] font-medium text-slate-400 uppercase tracking-wide">
                Precio referencia
              </span>
              {formattedPrice ? (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-extrabold text-slate-900 tracking-tight">
                    {formattedPrice}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    {product.currency || "MXN"}
                  </span>
                </div>
              ) : (
                <span className="text-sm font-semibold text-slate-700">
                  Ver precio actualizado
                </span>
              )}
            </div>
          </div>

          <Link
            href={`/go/${product.slug}`}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-semibold rounded-xl shadow-sm hover:shadow transition-all"
          >
            <span>Ver en Mercado Libre</span>
            <ExternalLink className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
