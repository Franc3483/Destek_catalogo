import { z } from "zod";

/** Longitudes máximas admitidas (la base de datos usa `text`, sin tope). */
export const PRODUCT_TITLE_MAX_LENGTH = 1000;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 5000;

export const productSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "El título es requerido")
    .refine(
      (value) => value.length <= PRODUCT_TITLE_MAX_LENGTH,
      (value) => ({
        message: `El título tiene ${value.length} caracteres (máximo ${PRODUCT_TITLE_MAX_LENGTH})`,
      })
    ),
  category_id: z.string().uuid("Categoría inválida").optional().nullable(),
  short_description: z
    .string()
    .trim()
    .refine(
      (value) => value.length <= PRODUCT_DESCRIPTION_MAX_LENGTH,
      (value) => ({
        message: `La descripción tiene ${value.length} caracteres (máximo ${PRODUCT_DESCRIPTION_MAX_LENGTH})`,
      })
    )
    .optional()
    .nullable(),
  price_ref: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine((val) => {
      if (!val) return true;
      const n = parseFloat(val);
      return !isNaN(n) && n >= 0;
    }, "Precio de referencia inválido"),
  currency: z.string().trim().min(1).max(10).default("MXN"),
  image_url: z
    .string()
    .trim()
    .url("URL de imagen inválida")
    .refine((u) => u.startsWith("https://") || u.startsWith("http://"), {
      message: "La URL de imagen debe comenzar con http:// o https://",
    })
    .optional()
    .nullable(),
  affiliate_url: z
    .string()
    .trim()
    .url("URL de afiliado inválida")
    .refine((u) => u.startsWith("https://"), {
      message: "La URL de afiliado debe comenzar con https://",
    }),
  badge_text: z.string().trim().max(50, "El badge es muy largo").optional().nullable(),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  sort_order: z.number().int().min(0).default(0),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, "El nombre es requerido").max(100),
  slug: z
    .string()
    .trim()
    .min(1, "El slug es requerido")
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug inválido: usa solo minúsculas, números y guiones"),
  sort_order: z.number().int().min(0).default(0),
});

export type ProductInput = z.infer<typeof productSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Limpia el texto de búsqueda antes de construir un filtro PostgREST (`.or()`).
 * Los caracteres `,` `(` `)` rompen la sintaxis del filtro y `%/_"` son
 * comodines o delimitadores que permitirían ampliar la consulta fuera de lo
 * esperado. Se conserva el texto legible (letras, números, espacios y signos).
 */
export function sanitizeSearchTerm(text: string): string {
  return text
    .replace(/[,()"\\%_]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}
