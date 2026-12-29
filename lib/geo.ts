export interface ClickGeoRow {
  country: string | null;
  region: string | null;
  city: string | null;
  clicked_at: string;
}

export interface GeoBucket {
  label: string;
  sublabel?: string;
  count: number;
  percent: number;
}

export interface ClickGeoSummary {
  totalTracked: number;
  countries: GeoBucket[];
  cities: GeoBucket[];
}

export function safeDecodeHeader(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    return decodeURIComponent(trimmed).slice(0, 100);
  } catch {
    return trimmed.slice(0, 100);
  }
}

export function formatCountryName(code: string | null | undefined): string {
  if (!code) return "Desconocido";
  const upper = code.trim().toUpperCase();
  if (!upper) return "Desconocido";
  try {
    const display = new Intl.DisplayNames(["es"], { type: "region" });
    return display.of(upper) || upper;
  } catch {
    return upper;
  }
}

export function summarizeClickLocations(rows: ClickGeoRow[]): ClickGeoSummary {
  const withGeo = rows.filter((r) => Boolean(r.country || r.city || r.region));
  const totalTracked = withGeo.length;

  const countryMap = new Map<string, { code: string; count: number }>();
  const cityMap = new Map<
    string,
    { label: string; sublabel: string; count: number }
  >();

  for (const row of withGeo) {
    const code = (row.country || "").trim().toUpperCase() || "XX";
    const cEntry = countryMap.get(code);
    if (cEntry) cEntry.count += 1;
    else countryMap.set(code, { code, count: 1 });

    const cityLabel = row.city?.trim() || "Ciudad no identificada";
    const subParts = [row.region?.trim(), code !== "XX" ? formatCountryName(code) : null].filter(
      Boolean
    );
    const sublabel = subParts.join(", ");
    const cityKey = `${cityLabel.toLowerCase()}|${sublabel.toLowerCase()}`;
    const cityEntry = cityMap.get(cityKey);
    if (cityEntry) cityEntry.count += 1;
    else cityMap.set(cityKey, { label: cityLabel, sublabel, count: 1 });
  }

  const countries: GeoBucket[] = Array.from(countryMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map(({ code, count }) => ({
      label: code === "XX" ? "Desconocido" : `${formatCountryName(code)} (${code})`,
      count,
      percent: totalTracked > 0 ? Math.round((count / totalTracked) * 100) : 0,
    }));

  const cities: GeoBucket[] = Array.from(cityMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map(({ label, sublabel, count }) => ({
      label,
      sublabel: sublabel || undefined,
      count,
      percent: totalTracked > 0 ? Math.round((count / totalTracked) * 100) : 0,
    }));

  return { totalTracked, countries, cities };
}
