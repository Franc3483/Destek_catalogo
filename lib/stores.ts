export const STORE_PRESETS = [
  "Mercado Libre",
  "Amazon",
  "AliExpress",
  "Walmart",
  "Liverpool",
  "Coppel",
  "Temu",
  "SHEIN",
  "eBay",
  "Vendedor independiente",
] as const;

export const STORE_NAME_MAX_LENGTH = 80;

export interface StoreInfo {
  label: string;
  key: string;
  badgeClass: string;
  hostname: string | null;
  isAutoDetected: boolean;
}

const DOMAIN_RULES: Array<{
  key: string;
  label: string;
  matches: (host: string) => boolean;
}> = [
  {
    key: "mercado-libre",
    label: "Mercado Libre",
    matches: (h) =>
      h.includes("mercadolibre.") ||
      h.includes("mercadolivre.") ||
      h === "meli.la" ||
      h.endsWith(".meli.la") ||
      h === "meli.co" ||
      h.endsWith(".meli.co"),
  },
  {
    key: "amazon",
    label: "Amazon",
    matches: (h) =>
      h.includes("amazon.") ||
      h === "amzn.to" ||
      h.endsWith(".amzn.to") ||
      h === "a.co" ||
      h.endsWith(".a.co"),
  },
  {
    key: "aliexpress",
    label: "AliExpress",
    matches: (h) => h.includes("aliexpress."),
  },
  {
    key: "walmart",
    label: "Walmart",
    matches: (h) => h.includes("walmart."),
  },
  {
    key: "liverpool",
    label: "Liverpool",
    matches: (h) => h.includes("liverpool."),
  },
  {
    key: "coppel",
    label: "Coppel",
    matches: (h) => h.includes("coppel."),
  },
  {
    key: "temu",
    label: "Temu",
    matches: (h) => h.includes("temu."),
  },
  {
    key: "shein",
    label: "SHEIN",
    matches: (h) => h.includes("shein."),
  },
  {
    key: "ebay",
    label: "eBay",
    matches: (h) => h.includes("ebay."),
  },
  {
    key: "etsy",
    label: "Etsy",
    matches: (h) => h.includes("etsy."),
  },
];

function extractHostname(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    return parsed.hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

function normalizeKey(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes("mercado libre") || lower.includes("mercadolibre") || lower === "ml") {
    return "mercado-libre";
  }
  if (lower.includes("amazon")) return "amazon";
  if (lower.includes("aliexpress")) return "aliexpress";
  if (lower.includes("walmart")) return "walmart";
  if (lower.includes("liverpool")) return "liverpool";
  if (lower.includes("coppel")) return "coppel";
  if (lower.includes("temu")) return "temu";
  if (lower.includes("shein")) return "shein";
  if (lower.includes("ebay")) return "ebay";
  if (lower.includes("etsy")) return "etsy";
  if (lower.includes("independiente")) return "independiente";
  return lower
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "otra";
}

function getBadgeClassByKey(key: string): string {
  switch (key) {
    case "mercado-libre":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "amazon":
      return "bg-orange-50 text-orange-800 border-orange-200";
    case "aliexpress":
      return "bg-rose-50 text-rose-800 border-rose-200";
    case "walmart":
      return "bg-blue-50 text-blue-800 border-blue-200";
    case "liverpool":
      return "bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200";
    case "coppel":
      return "bg-sky-50 text-sky-800 border-sky-200";
    case "temu":
      return "bg-red-50 text-red-800 border-red-200";
    case "shein":
      return "bg-slate-100 text-slate-800 border-slate-300";
    case "ebay":
      return "bg-indigo-50 text-indigo-800 border-indigo-200";
    case "etsy":
      return "bg-amber-50 text-orange-800 border-orange-200";
    case "independiente":
      return "bg-teal-50 text-teal-800 border-teal-200";
    default:
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
}

export function detectStoreFromUrl(url: string | null | undefined): string | null {
  const host = extractHostname(url);
  if (!host) return null;
  const matched = DOMAIN_RULES.find((rule) => rule.matches(host));
  return matched ? matched.label : null;
}

export function getStoreInfo(
  storeName: string | null | undefined,
  affiliateUrl: string | null | undefined
): StoreInfo {
  const hostname = extractHostname(affiliateUrl);
  const custom = storeName?.trim();

  if (custom) {
    const key = normalizeKey(custom);
    return {
      label: custom,
      key,
      badgeClass: getBadgeClassByKey(key),
      hostname,
      isAutoDetected: false,
    };
  }

  const detected = detectStoreFromUrl(affiliateUrl);
  if (detected) {
    const key = normalizeKey(detected);
    return {
      label: detected,
      key,
      badgeClass: getBadgeClassByKey(key),
      hostname,
      isAutoDetected: true,
    };
  }

  return {
    label: hostname || "Sin definir",
    key: hostname ? "independiente" : "otra",
    badgeClass: hostname
      ? getBadgeClassByKey("independiente")
      : "bg-slate-100 text-slate-600 border-slate-200",
    hostname,
    isAutoDetected: true,
  };
}

export function isIndependentStore(
  storeName: string | null | undefined
): boolean {
  if (!storeName) return false;
  return storeName.toLowerCase().includes("independiente");
}

export function buildOrderMailtoHref(product: {
  title: string;
  contact_email?: string | null;
}): string | null {
  const email = product.contact_email?.trim();
  if (!email) return null;
  const subject = `Pedido / disponibilidad: ${product.title}`;
  const body = `Hola, me interesa el producto "${product.title}". ¿Podrían confirmarme disponibilidad y cómo realizar el pedido?`;
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}
