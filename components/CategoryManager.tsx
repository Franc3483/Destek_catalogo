"use client";

import { useState } from "react";
import { createCategory, deleteCategory } from "@/lib/actions/categories";
import { slugify } from "@/lib/validations";
import { FolderPlus, Trash2 } from "lucide-react";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
}

interface CategoryManagerProps {
  categories: CategoryRow[];
}

export default function CategoryManager({ categories }: CategoryManagerProps) {
  const [state, setState] = useState<{ success: boolean; error?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  async function onCreate(formData: FormData) {
    setLoading(true);
    const result = await createCategory(null, formData);
    setState(result);
    setLoading(false);
    if (result.success) {
      setName("");
      setSlug("");
      setSlugEdited(false);
    }
  }

  async function onDelete(id: string) {
    if (!confirm("¿Eliminar esta categoría? Los productos quedarán sin categoría.")) return;
    const result = await deleteCategory(id);
    setState(result);
  }

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-slate-900">Gestor de categorías</h2>
        <p className="text-sm text-slate-500">
          Organiza tu catálogo con categorías claras para mejorar el filtrado.
        </p>
      </div>

      {state && !state.success && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">
          {state.error}
        </div>
      )}
      {state && state.success && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm border border-emerald-200">
          Operación realizada correctamente.
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onCreate(new FormData(e.currentTarget));
        }}
        className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-6 items-end"
        noValidate
      >
        <div className="md:col-span-5">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Nombre
          </label>
          <input
            name="name"
            required
            value={name}
            onChange={(e) => {
              const val = e.target.value;
              setName(val);
              if (!slugEdited) {
                setSlug(slugify(val));
              }
            }}
            placeholder="Ej. Tecnología y Audio"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
          />
        </div>
        <div className="md:col-span-4">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Slug (URL)
          </label>
          <input
            name="slug"
            required
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setSlugEdited(true);
            }}
            placeholder="tecnologia-y-audio"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
          />
        </div>
        <div className="md:col-span-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Orden
          </label>
          <input
            name="sort_order"
            type="number"
            defaultValue={0}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl disabled:opacity-50 transition-colors"
          >
            <FolderPlus className="w-4 h-4" />
            {loading ? "Creando..." : "Crear"}
          </button>
        </div>
      </form>

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4 font-semibold">Nombre</th>
              <th className="py-3 px-4 font-semibold">Slug</th>
              <th className="py-3 px-4 font-semibold">Orden</th>
              <th className="py-3 px-4 font-semibold text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {categories.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-slate-400 text-xs">
                  No hay categorías creadas todavía.
                </td>
              </tr>
            ) : (
              categories.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium text-slate-900">{c.name}</td>
                  <td className="py-3 px-4 text-slate-500 font-mono text-xs">{c.slug}</td>
                  <td className="py-3 px-4 text-slate-600">{c.sort_order}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onDelete(c.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-1 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
