export function formatPrice(
  price: number | null | undefined,
  currency: string | null | undefined = "MXN"
): string | null {
  if (price === null || price === undefined) return null;
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: currency || "MXN",
    maximumFractionDigits: 2,
  }).format(price);
}
