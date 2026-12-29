"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Search, X, ArrowUpDown, RotateCcw, SlidersHorizontal } from "lucide-react";

interface SearchFiltersProps {
  categories: { id: string; name: string; slug: string; sort_order: number }[];
  query: string;
  category: string;
  sort: string;
}

export function SearchFilters({
  categories,
  query,
  category,
  sort,
}: SearchFiltersProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [localQuery, setLocalQuery] = useState(query);

  useEffect(() => {
    setLocalQuery(query);
  }, [query]);

  function navigateWith(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}#productos` : `${pathname}#productos`);
  }

  const hasActiveFilters = Boolean(
    query || category || (sort && sort !== "sort_order")
  );

  return (
    <div id="productos" className="space-y-4 scroll-mt-20">
      {/* Buscador móvil + barra de ordenamiento y filtros */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Buscador visible en móvil (en desktop está en el header) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateWith({ q: localQuery.trim() });
          }}
          className="flex md:hidden items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar en la tienda..."
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              aria-label="Buscar productos"
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
            />
            {localQuery && (
              <button
                type="button"
                onClick={() => {
                  setLocalQuery("");
                  if (query) navigateWith({ q: "" });
                }}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-200/60"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors shrink-0"
          >
            Buscar
          </button>
        </form>

        {/* Selector desplegable de categorías */}
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 sm:flex-none sm:min-w-[260px] md:max-w-sm">
            <SlidersHorizontal className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Filtrar por categoría"
              value={category}
              onChange={(e) => navigateWith({ category: e.target.value })}
              className="w-full pl-9 pr-8 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none font-semibold text-slate-700 cursor-pointer"
            >
              <option value="">
                Todas las categorías ({categories.length})
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {category && (() => {
            const activeCat = categories.find((c) => c.id === category);
            if (!activeCat) return null;
            return (
              <button
                type="button"
                onClick={() => navigateWith({ category: "" })}
                title="Quitar filtro de categoría"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
              >
                <span>{activeCat.name}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            );
          })()}
        </div>

        {/* Ordenamiento y limpiar */}
        <div className="flex items-center gap-2 md:border-l md:border-slate-200 md:pl-3 shrink-0">
          <div className="relative flex-1 md:w-52">
            <ArrowUpDown className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Ordenar por"
              onChange={(e) => navigateWith({ sort: e.target.value })}
              value={sort}
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none font-semibold text-slate-700 cursor-pointer"
            >
              <option value="sort_order">Destacados primero</option>
              <option value="clicks">Más populares</option>
              <option value="price_asc">Precio: menor a mayor</option>
              <option value="price_desc">Precio: mayor a menor</option>
              <option value="title">Nombre: A - Z</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setLocalQuery("");
                router.push(pathname);
              }}
              title="Limpiar filtros"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Limpiar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
