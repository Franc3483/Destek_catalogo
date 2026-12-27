"use server";

import { requireAdmin } from "@/lib/auth";
import {
  extractItemId,
  extractTitleFromUrl,
  getMercadoLibreItem,
  hasMercadoLibreCredentials,
  isMercadoLibreUrl,
  searchMercadoLibreItems,
  stripHtml,
  type MercadoLibreSearchHit,
} from "@/lib/mercadolibre";

export type ImportProductState = {
  success: boolean;
  error?: string;
  /** Datos listos para rellenar el formulario. */
  data?: {
    title: string;
    price: number | null;
    currency: string;
    image: string | null;
    description: string | null;
    permalink: string;
    categoryName: string | null;
  };
  /** Titulo deducido de la URL (funciona sin credenciales). */
  titleHint?: string | null;
  /** Pide configurar las credenciales de la API de Mercado Libre. */
  needsCredentials?: boolean;
};

export type SearchProductsState = {
  success: boolean;
  error?: string;
  results?: MercadoLibreSearchHit[];
  needsCredentials?: boolean;
};

/**
 * Importa los datos de un producto de Mercado Libre a partir de su enlace.
 * - Con credenciales de la API: rellena titulo, precio, imagen y descripcion.
 * - Sin credenciales: solo puede deducir el titulo desde la URL.
 */
export async function importProductFromLink(
  _prevState: ImportProductState | null,
  formData: FormData
): Promise<ImportProductState> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  const url = ((formData.get("product_url") as string) || "").trim();
  if (!url) {
    return { success: false, error: "Pega el enlace del producto de Mercado Libre." };
  }
  if (!/^https?:\/\//i.test(url)) {
    return { success: false, error: "El enlace debe empezar con http:// o https://" };
  }
  if (!isMercadoLibreUrl(url)) {
    return {
      success: false,
      error: "El enlace no parece ser de Mercado Libre o Meli.",
    };
  }

  const titleHint = extractTitleFromUrl(url);
  const itemId = extractItemId(url);

  if (!itemId) {
    return {
      success: false,
      error:
        "De este enlace no se pudo obtener el ID del producto. Si es un link de afiliado corto (/sec/...), usa la búsqueda por nombre o pega el link canónico del producto.",
      titleHint,
    };
  }

  if (!hasMercadoLibreCredentials()) {
    return {
      success: false,
      error:
        "Para leer precio, imagen y descripción hacen falta las credenciales de la API de Mercado Libre (MERCADOLIBRE_CLIENT_ID y MERCADOLIBRE_CLIENT_SECRET). Se completó únicamente el título.",
      titleHint,
      needsCredentials: true,
    };
  }

  const item = await getMercadoLibreItem(itemId);
  if (!item) {
    return {
      success: false,
      error:
        "Mercado Libre no devolvió datos para ese producto. Verifica el enlace o las credenciales de la API.",
      titleHint,
    };
  }

  return {
    success: true,
    data: {
      title: item.title || titleHint || "",
      price: item.price,
      currency: item.currency || "MXN",
      image: item.image,
      description: stripHtml(item.description),
      permalink: item.permalink,
      categoryName: item.categoryName,
    },
  };
}

/** Busca productos en Mercado Libre para elegir uno e importarlo. */
export async function searchMercadoLibreProducts(
  _prevState: SearchProductsState | null,
  formData: FormData
): Promise<SearchProductsState> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  const query = ((formData.get("query") as string) || "").trim();
  if (query.length < 3) {
    return { success: false, error: "Escribe al menos 3 caracteres para buscar." };
  }

  if (!hasMercadoLibreCredentials()) {
    return {
      success: false,
      error:
        "La búsqueda necesita las credenciales de la API de Mercado Libre (MERCADOLIBRE_CLIENT_ID y MERCADOLIBRE_CLIENT_SECRET).",
      needsCredentials: true,
    };
  }

  const results = await searchMercadoLibreItems(query);
  if (results.length === 0) {
    return {
      success: false,
      error: "No se encontraron productos con ese nombre.",
    };
  }

  return { success: true, results };
}