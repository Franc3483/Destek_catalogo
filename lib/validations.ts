import { z } from "zod";
import { STORE_NAME_MAX_LENGTH } from "@/lib/stores";
import { isImageDataUrl, MAX_IMAGE_DATA_URL_LENGTH } from "@/lib/image-compress";

/** Longitudes máximas admitidas (la base de datos usa `text`, sin tope). */
export const PRODUCT_TITLE_MAX_LENGTH = 1000;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 5000;

const productImageField = z
  .string()
  .trim()
  .refine(
    (u) => {
      if (isImageDataUrl(u)) {
        return u.length <= MAX_IMAGE_DATA_URL_LENGTH;
      }
      try {
        const parsed = new URL(u);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    (u) => ({
      message: isImageDataUrl(u)
        ? "La imagen comprimida excede el tamaño permitido."
        : "La imagen debe ser una URL válida (http:// o https://) o una foto subida.",
    })
  )
  .optional()
  .nullable();

export const productSchema = z
  .object({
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
    image_url: productImageField,
    image_url_2: productImageField,
    affiliate_url: z
      .string()
      .trim()
      .refine(
        (u) => {
          if (!u) return true;
          try {
            const parsed = new URL(u);
            return parsed.protocol === "https:";
          } catch {
            return false;
          }
        },
        { message: "La URL de afiliado debe ser válida y comenzar con https://" }
      )
      .optional()
      .nullable(),
    store_name: z
      .string()
      .trim()
      .max(STORE_NAME_MAX_LENGTH, `El nombre de la tienda no puede superar ${STORE_NAME_MAX_LENGTH} caracteres`)
      .optional()
      .nullable(),
    contact_email: z
      .string()
      .trim()
      .refine(
        (e) => {
          if (!e) return true;
          return z.string().email().safeParse(e).success;
        },
        { message: "El correo de contacto no es válido" }
      )
      .optional()
      .nullable(),
    badge_text: z.string().trim().max(50, "El badge es muy largo").optional().nullable(),
    is_featured: z.boolean().default(false),
    is_active: z.boolean().default(true),
    sort_order: z.number().int().min(0).default(0),
  })
  .superRefine((data, ctx) => {
    const hasUrl = Boolean(data.affiliate_url && data.affiliate_url.trim());
    const hasEmail = Boolean(data.contact_email && data.contact_email.trim());
    if (!hasUrl && !hasEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["affiliate_url"],
        message: "Ingresa una URL de afiliado (https://) o un correo de contacto para pedidos.",
      });
    }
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
