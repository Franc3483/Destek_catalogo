export const REPORT_PREFIX = "REPORT::";

export type ReportReason = "link_error" | "price_changed" | "inactive";

export interface ProductReport {
  id: number;
  product_id: string;
  reason: ReportReason;
  note: string | null;
  created_at: string;
}

export function parseReportReferer(referer: string | null): {
  reason: ReportReason;
  note: string | null;
} | null {
  if (!referer || !referer.startsWith(REPORT_PREFIX)) return null;
  try {
    const raw = JSON.parse(referer.slice(REPORT_PREFIX.length)) as {
      reason?: string;
      note?: string | null;
    };
    if (
      raw.reason === "link_error" ||
      raw.reason === "price_changed" ||
      raw.reason === "inactive"
    ) {
      return {
        reason: raw.reason,
        note: raw.note || null,
      };
    }
  } catch {
    // Formato inválido
  }
  return null;
}
