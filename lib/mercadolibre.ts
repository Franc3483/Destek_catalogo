/**
 * Cliente de la API oficial de Mercado Libre.
 *
 * Nota: Mercado Libre bloquea la lectura de sus páginas HTML desde IPs de
 * servidor (403 anti-bot), por eso no se hace scraping: se usa la API
 * oficial, que requiere credenciales de aplicación (Client ID / Secret).
 */

const ML_API = "https://api.mercadolibre.com";

export type MercadoLibreItem = {
  id: string;
  title: string;
  price: number | null;
  currency: string;
  image: string | null;
  description: string | null;
  permalink: string;
  categoryId: string | null;
  categoryName: string | null;
};

export type MercadoLibreSearchHit = {
  id: string;
  title: string;
  price: number | null;
  currency: string;
  image: string | null;
  permalink: string;
};

let cachedToken: { token: string; expiresAt: number } | null = null;

export function hasMercadoLibreCredentials(): boolean {
  return Boolean(
    process.env.MERCADOLIBRE_CLIENT_ID && process.env.MERCADOLIBRE_CLIENT_SECRET
  );
}

export function getMercadoLibreSiteId(): string {
  return (process.env.MERCADOLIBRE_SITE_ID || "MLM").toUpperCase();
}

/** Token OAuth de la aplicacion (se cachea hasta nearly expirar). */
async function getAccessToken(): Promise<string | null> {
  const clientId = process.env.MERCADOLIBRE_CLIENT_ID;
  const clientSecret = process.env.MERCADOLIBRE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token;
  }

  try {
    const res = await fetch(`${ML_API}/oauth/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
      }),
      cache: "no-store",
    });

    if (!res.ok) return null;

    const data = (await res.json()) as {
      access_token: string;
      expires_in: number;
    };
    const ttl = Math.max(60, (data.expires_in || 3600) - 120);
    cachedToken = {
      token: data.access_token,
      expiresAt: Date.now() + ttl * 1000,
    };
    return data.access_token;
  } catch {
    return null;
  }
}

/** Acepta solo enlaces https de Mercado Libre / Meli. */
export function isMercadoLibreUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === "meli.com" ||
      host.endsWith(".meli.com") ||
      host === "mercadolibre.com.mx" ||
      host.endsWith(".mercadolibre.com.mx") ||
      host === "mercadolibre.com.ar" ||
      host.endsWith(".mercadolibre.com.ar") ||
      host === "mercadolibre.com.co" ||
      host.endsWith(".mercadolibre.com.co") ||
      host === "mercadolibre.cl" ||
      host.endsWith(".mercadolibre.cl")
    );
  } catch {
    return false;
  }
}

/**
 * Extrae el ID del item de una URL de producto de Mercado Libre.
 * Ejemplos: /MLA-1234567890-slug-JM_1234567890, /p/MLM1234567890,
 * /items/MLM1234567890. Los links cortos de afiliado (/sec/...) no lo
 * traen: hay que resolverlos o buscar por nombre.
 */
export function extractItemId(url: string): string | null {
  try {
    const path = new URL(url.trim()).pathname;

    const patterns = [
      /\/items\/([A-Z]{3}-?\d{6,})/i,
      /\/p\/([A-Z]{3}-?\d{6,})/i,
      /\/(ML[A-Z]?)-(\d{6,})/i,
      /-(ML[A-Z]?)-(\d{6,})-/i,
      /_(\d{6,})(?:\/|$)/,
    ];

    for (const pattern of patterns) {
      const match = path.match(pattern);
      if (match) {
        const raw = match[0];
        const digits = raw.match(/\d{6,}/)?.[0];
        const prefix = raw.match(/ML[A-Z]?/i)?.[0];
        if (digits && prefix) {
          return `${prefix.toUpperCase()}${digits}`;
        }
        if (digits) {
          return `${getMercadoLibreSiteId()}${digits}`;
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

/** Deduce un titulo legible a partir del slug de la URL. */
export function extractTitleFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const segments = parsed.pathname.split("/").filter(Boolean);
    let candidate = "";

    for (const segment of segments) {
      if (/^ML[A-Z]?-?\d{6,}$/i.test(segment)) continue;
      if (/^JM_/i.test(segment)) continue;
      if (/^(items|p|sec|productos|producto)$/i.test(segment)) continue;
      if (segment.length > candidate.length) candidate = segment;
    }

    if (!candidate) return null;

    const cleaned = candidate
      .replace(/^ML[A-Z]?-?\d{6,}-/i, "")
      .replace(/-JM_?\d*$/i, "")
      .replace(/-JM$/i, "")
      .replace(/\.(html?|php)$/i, "")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleaned || cleaned.length < 3) return null;

    const minorWords = new Set([
      "de", "la", "el", "los", "las", "un", "una", "y", "e", "o", "u",
      "en", "con", "para", "sin", "a", "del", "al", "por",
    ]);

    return cleaned
      .split(" ")
      .map((word, index) => {
        const lower = word.toLowerCase();
        if (index > 0 && minorWords.has(lower)) return lower;
        if (/^\d+$/.test(lower)) return lower;
        return lower.charAt(0).toUpperCase() + lower.slice(1);
      })
      .join(" ");
  } catch {
    return null;
  }
}

/**
 * Construye la URL de la imagen de un producto de Mercado Libre a partir del
 * ID del item. No requiere credenciales: el CDN de mlstatic sirve la foto
 * publica con este patron (por ejemplo D_NQ_NP_2X_20649365-V-F.jpg).
 */
export function buildImageUrlFromItemId(itemId: string | null): string | null {
  if (!itemId) return null;
  const digits = itemId.match(/\d{6,}/)?.[0];
  if (!digits) return null;
  return `https://http2.mlstatic.com/D_NQ_NP_2X_${digits}-V-F.jpg`;
}

/** Variantes alternativas por si el item no usa el patron principal. */
export function buildImageUrlCandidates(itemId: string | null): string[] {
  if (!itemId) return [];
  const digits = itemId.match(/\d{6,}/)?.[0];
  if (!digits) return [];
  return [
    `https://http2.mlstatic.com/D_NQ_NP_2X_${digits}-V-F.jpg`,
    `https://http2.mlstatic.com/D_NQ_NP_2X_${digits}-V-N.jpg`,
    `https://http2.mlstatic.com/D_Q_NP_2X_${digits}-V-F.jpg`,
    `https://http2.mlstatic.com/D_Q_NP_2X_${digits}-V-N.jpg`,
  ];
}

/** Comprueba que la imagen exista de verdad en el CDN de Mercado Libre. */
export async function findExistingImage(
  itemId: string | null
): Promise<string | null> {
  for (const candidate of buildImageUrlCandidates(itemId)) {
    try {
      // El CDN no acepta HEAD (405): se pide un rango pequeno con GET.
      const res = await fetch(candidate, {
        method: "GET",
        headers: { Range: "bytes=0-1024", Accept: "image/*" },
        cache: "no-store",
      });
      if (res.ok) return candidate;
    } catch {
      // siguiente variante
    }
  }
  return null;
}

/** Detecta el badge de oferta a partir de los filtros del link. */
export function extractBadgeFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const filters = parsed.searchParams.get("pdp_filters") || "";
    if (!filters) return null;
    if (/(^|:)deal($|:)/i.test(filters)) return "Oferta";
    if (/(^|:)sale($|:)/i.test(filters)) return "Oferta";
    if (/(^|:)discount($|:)/i.test(filters)) return "Oferta";
    return null;
  } catch {
    return null;
  }
}

export async function getMercadoLibreItem(
  itemId: string
): Promise<MercadoLibreItem | null> {
  const token = await getAccessToken();
  if (!token) return null;

  try {
    const res = await fetch(`${ML_API}/items/${itemId}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;

    const item = (await res.json()) as Record<string, any>;
    const pictures = (item.pictures || []) as { secure_url?: string; url?: string }[];

    return {
      id: String(item.id || itemId),
      title: typeof item.title === "string" ? item.title : "",
      price: typeof item.price === "number" ? item.price : null,
      currency: item.currency_id || "MXN",
      image: pictures[0]?.secure_url || pictures[0]?.url || item.thumbnail || null,
      description:
        typeof item.description === "string" ? item.description : null,
      permalink: typeof item.permalink === "string" ? item.permalink : "",
      categoryId: item.category_id ? String(item.category_id) : null,
      categoryName: typeof item.category_name === "string" ? item.category_name : null,
    };
  } catch {
    return null;
  }
}

export async function searchMercadoLibreItems(
  query: string
): Promise<MercadoLibreSearchHit[]> {
  const token = await getAccessToken();
  if (!token) return [];

  try {
    const url = `${ML_API}/sites/${getMercadoLibreSiteId()}/search?q=${encodeURIComponent(
      query
    )}&limit=8`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return [];

    const data = (await res.json()) as { results?: Record<string, any>[] };
    return (data.results || []).map((item) => ({
      id: String(item.id || ""),
      title: typeof item.title === "string" ? item.title : "",
      price: typeof item.price === "number" ? item.price : null,
      currency: item.currency_id || "MXN",
      image: item.thumbnail || item.pictures?.[0]?.secure_url || null,
      permalink: typeof item.permalink === "string" ? item.permalink : "",
    }));
  } catch {
    return [];
  }
}

/** Quita el HTML de las descripciones que devuelve la API. */
export function stripHtml(html: string | null | undefined): string | null {
  if (!html) return null;
  const text = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text.length > 0 ? text : null;
}