"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { describeSupabaseError } from "@/lib/errors";

export const REPORT_PREFIX = "REPORT::";

export type ReportReason = "link_error" | "price_changed" | "inactive";

export interface ProductReport {
  id: number;
  product_id: string;
  reason: ReportReason;
  note: string | null;
  created_at: string;
}

const submitReportSchema = z.object({
  productId: z.string().uuid("Producto inválido"),
  reason: z.enum(["link_error", "price_changed", "inactive"]),
  note: z
    .string()
    .trim()
    .max(200, "El comentario no puede superar los 200 caracteres")
    .optional(),
});

export async function submitProductReport(
  productId: string,
  reason: ReportReason,
  note?: string
): Promise<{ success: boolean; error?: string }> {
  const parsed = submitReportSchema.safeParse({ productId, reason, note });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.errors[0]?.message || "Datos del reporte inválidos.",
    };
  }

  try {
    const admin = createAdminClient();
    const payload = JSON.stringify({
      reason: parsed.data.reason,
      note: parsed.data.note || null,
    });

    const { error } = await admin.from("click_events").insert({
      product_id: parsed.data.productId,
      referer: `${REPORT_PREFIX}${payload}`,
    });

    if (error) {
      return {
        success: false,
        error: describeSupabaseError(error.message, "No se pudo guardar el reporte."),
      };
    }

    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo registrar el reporte.",
    };
  }
}

export async function dismissProductReport(
  reportId: number
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from("click_events")
      .delete()
      .eq("id", reportId)
      .like("referer", `${REPORT_PREFIX}%`);

    if (error) {
      return {
        success: false,
        error: describeSupabaseError(error.message, "No se pudo descartar el reporte."),
      };
    }

    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo descartar el reporte.",
    };
  }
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
