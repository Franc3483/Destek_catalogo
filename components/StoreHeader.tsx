"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Search,
  Heart,
  ShieldCheck,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import { useStorefront } from "@/components/StorefrontProvider";

interface StoreHeaderProps {
  initialQuery?: string;
}

export function StoreHeader({ initialQuery = "" }: StoreHeaderProps) {
  const router = useRouter();
  const { favorites, openFavorites } = useStorefront();
  const [searchValue, setSearchValue] = useState(initialQuery);

  useEffect(() => {
    setSearchValue(initialQuery);
  }, [initialQuery]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchValue.trim();
    if (trimmed) {
      router.push(`/?q=${encodeURIComponent(trimmed)}#productos`);
    } else {
      router.push("/#productos");
    }
  }

  return (
    <>
      {/* Barra superior de anuncios de tienda */}
      <div className="bg-slate-950 text-slate-200 text-[11px] sm:text-xs py-2 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex items-center justify-center sm:justify-between gap-4">
          <p className="flex items-center gap-1.5 font-medium text-center">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              <strong className="text-amber-300">Compra protegida:</strong>{" "}
              elige tus productos aquí y finaliza tu pago directo en{" "}
              <span className="underline decoration-amber-400/60 underline-offset-2">
                tienda oficial
              </span>
            </span>
          </p>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Enlaces oficiales verificados
          </span>
        </div>
      </div>

      {/* Header principal estilo e-commerce */}
      <header className="sticky top-0 z-30 bg-amber-400 border-b border-amber-500/40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3 sm:gap-6">
          {/* Logo de tienda */}
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-white p-1 flex items-center justify-center shadow-md overflow-hidden border border-amber-500/30 group-hover:scale-105 transition-transform">
              <img
                src="/logo-cuadrado.jpg"
                alt="Logo DESTEK Soluciones"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-950 block">
                DESTEK <span className="text-emerald-800">Soluciones</span>
              </span>
              <span className="hidden sm:block text-[10px] font-bold uppercase tracking-wider text-slate-800/80">
                Tienda Online · Tienda Oficial
              </span>
            </div>
          </Link>

          {/* Buscador integrado en header (desktop/tablet) */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-xl items-center relative"
          >
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Buscar productos, marcas y ofertas..."
              aria-label="Buscar en la tienda"
              className="w-full h-10 pl-4 pr-20 rounded-xl bg-white text-sm text-slate-900 placeholder:text-slate-400 shadow-sm border border-amber-500/30 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => {
                  setSearchValue("");
                  router.push("/");
                }}
                aria-label="Limpiar búsqueda"
                className="absolute right-11 text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Buscar"
              className="absolute right-1.5 w-8 h-8 rounded-lg bg-slate-950 hover:bg-slate-800 text-white flex items-center justify-center transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          {/* Acciones de usuario */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={openFavorites}
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white text-slate-900 text-xs sm:text-sm font-bold shadow-sm transition-all"
            >
              <Heart
                className={`w-4 h-4 ${
                  favorites.length > 0
                    ? "fill-rose-500 text-rose-500"
                    : "text-slate-700"
                }`}
              />
              <span className="hidden sm:inline">Favoritos</span>
              {favorites.length > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold">
                  {favorites.length}
                </span>
              )}
            </button>

            <Link
              href="/admin"
              title="Panel de administración"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-900/80 hover:text-slate-950 hover:bg-amber-300/70 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Admin</span>
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
