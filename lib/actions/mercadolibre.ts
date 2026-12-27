"use server";

import { requireAdmin } from "@/lib/auth";
import {
  extractBadgeFromUrl,
  extractItemId,
  extractTitleFromUrl,
  findExistingImage,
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
  data?: {
    title: string;
    price: number | null;
    currency: string;
    image: string | null;
    description: string | null;
    permalink: string;
    categoryName: string | null;
    badge: string | null;
  };
  /** Avisos sobre lo que no se pudo completar. */
  notes?: string[];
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
 *
 * Sin credenciales de la API se obtiene del propio enlace:
 *   - titulo (del slug de la URL)
 *   - imagen (el CDN de mlstatic la sirve a partir del ID del item)
 *   - badge "Oferta" (si el link trae el filtro de descuento)
 * Con credenciales, además, se leen el precio y la descripción de la API.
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
  const badge = extractBadgeFromUrl(url);

  if (!itemId) {
    return {
      success: false,
      error:
        "De este enlace no se pudo obtener el ID del producto (los links cortos /sec/... no lo traen). Usa la búsqueda por nombre o pega el link canónico del producto.",
      titleHint,
    };
  }

  const notes: string[] = [];

  // Datos que se obtienen del propio enlace (sin credenciales).
  let title = titleHint || "";
  let image = await findExistingImage(itemId);
  let price: number | null = null;
  let description: string | null = null;
  let categoryName: string | null = null;
  let permalink = url;

  if (hasMercadoLibreCredentials()) {
    const item = await getMercadoLibreItem(itemId);
    if (item) {
      title = item.title || title;
      price = item.price;
      description = stripHtml(item.description);
      image = item.image || image;
      categoryName = item.categoryName;
      permalink = item.permalink || permalink;
    } else {
      notes.push(
        "No se pudo consultar la API de Mercado Libre: se usaron los datos del enlace."
      );
    }
  } else {
    notes.push(
      "El precio y la descripción no se pueden leer sin las credenciales de la API de Mercado Libre (MERCADOLIBRE_CLIENT_ID / MERCADOLIBRE_CLIENT_SECRET): pégalos a mano o activa las credenciales en Vercel."
    );
  }

  if (!image) notes.push("No se encontró la imagen del producto en el CDN de Mercado Libre.");
  if (!title) notes.push("No se pudo deducir el título del enlace.");

  return {
    success: true,
    data: {
      title,
      price,
      currency: "MXN",
      image,
      description,
      permalink,
      categoryName,
      badge,
    },
    notes,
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
        "La búsqueda por nombre necesita las credenciales de la API de Mercado Libre (MERCADOLIBRE_CLIENT_ID y MERCADOLIBRE_CLIENT_SECRET).",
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