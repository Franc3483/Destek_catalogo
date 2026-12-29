"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { describeSupabaseError } from "@/lib/errors";
import type { OrderStatus } from "@/lib/orders";

const submitOrderSchema = z
  .object({
    productId: z.string().uuid("Producto inválido"),
    customerName: z
      .string()
      .trim()
      .min(2, "Ingresa tu nombre completo")
      .max(120, "El nombre es muy largo"),
    customerEmail: z
      .string()
      .trim()
      .refine(
        (v) => !v || z.string().email().safeParse(v).success,
        "El correo electrónico no es válido"
      )
      .optional(),
    customerPhone: z
      .string()
      .trim()
      .max(30, "El teléfono es muy largo")
      .refine(
        (v) => !v || v.replace(/\D/g, "").length >= 7,
        "Ingresa un teléfono válido (mínimo 7 dígitos)"
      )
      .optional(),
    quantity: z.coerce
      .number()
      .int()
      .min(1, "La cantidad mínima es 1")
      .max(99, "La cantidad máxima es 99"),
    shippingZone: z
      .string()
      .trim()
      .max(150, "La ciudad / C.P. no puede superar 150 caracteres")
      .optional(),
    notes: z
      .string()
      .trim()
      .max(500, "Las notas no pueden superar 500 caracteres")
      .optional(),
  })
  .superRefine((data, ctx) => {
    const hasEmail = Boolean(data.customerEmail && data.customerEmail.trim());
    const hasPhone = Boolean(data.customerPhone && data.customerPhone.trim());
    if (!hasEmail && !hasPhone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customerEmail"],
        message: "Deja al menos un correo electrónico o un teléfono de contacto.",
      });
    }
  });

export interface SubmitOrderInput {
  productId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  quantity: number;
  shippingZone?: string;
  notes?: string;
}

export async function submitOrderRequest(
  input: SubmitOrderInput
): Promise<{ success: boolean; orderId?: string; error?: string }> {
  const parsed = submitOrderSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error:
        parsed.error.errors[0]?.message ||
        "Revisa los datos de tu solicitud.",
    };
  }

  try {
    const admin = createAdminClient();
    const { data: product, error: prodError } = await admin
      .from("products")
      .select("*")
      .eq("id", parsed.data.productId)
      .eq("is_active", true)
      .single();

    if (prodError || !product) {
      return {
        success: false,
        error: "Este producto ya no está disponible.",
      };
    }

    const row = product as Record<string, unknown>;
    const { data: inserted, error } = await admin
      .from("order_requests")
      .insert({
        product_id: parsed.data.productId,
        product_title: String(row.title || "Producto"),
        product_price_ref:
          row.price_ref != null ? Number(row.price_ref) : null,
        currency: String(row.currency || "MXN"),
        seller_store:
          typeof row.store_name === "string" ? row.store_name : null,
        seller_email:
          typeof row.contact_email === "string" ? row.contact_email : null,
        customer_name: parsed.data.customerName,
        customer_email: parsed.data.customerEmail || null,
        customer_phone: parsed.data.customerPhone || null,
        quantity: parsed.data.quantity,
        shipping_zone: parsed.data.shippingZone || null,
        notes: parsed.data.notes || null,
        status: "pending",
      })
      .select("id")
      .single();

    if (error) {
      if (/order_requests|relation .* does not exist/i.test(error.message)) {
        return {
          success: false,
          error:
            "El módulo de pedidos aún no está activado en Supabase. Ejecuta sql/add-order-requests.sql en el SQL Editor.",
        };
      }
      return {
        success: false,
        error: describeSupabaseError(
          error.message,
          "No se pudo enviar tu solicitud de pedido."
        ),
      };
    }

    revalidatePath("/admin");
    return { success: true, orderId: inserted?.id };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo registrar la solicitud de pedido.",
    };
  }
}

const updateOrderSchema = z.object({
  id: z.string().uuid("Pedido inválido"),
  status: z.enum(["pending", "contacted", "quoted", "completed", "cancelled"]),
  quoteNotes: z.string().trim().max(1000).optional(),
});

export async function updateOrderRequest(
  id: string,
  status: OrderStatus,
  quoteNotes?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  const parsed = updateOrderSchema.safeParse({ id, status, quoteNotes });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.errors[0]?.message || "Datos inválidos.",
    };
  }

  try {
    const admin = createAdminClient();
    const updatePayload: Record<string, unknown> = {
      status: parsed.data.status,
      updated_at: new Date().toISOString(),
    };
    if (parsed.data.quoteNotes !== undefined) {
      updatePayload.quote_notes = parsed.data.quoteNotes || null;
    }

    const { error } = await admin
      .from("order_requests")
      .update(updatePayload)
      .eq("id", parsed.data.id);

    if (error) {
      return {
        success: false,
        error: describeSupabaseError(
          error.message,
          "No se pudo actualizar el pedido."
        ),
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
          : "No se pudo actualizar el pedido.",
    };
  }
}

export async function deleteOrderRequest(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from("order_requests")
      .delete()
      .eq("id", id);

    if (error) {
      return {
        success: false,
        error: describeSupabaseError(
          error.message,
          "No se pudo eliminar el pedido."
        ),
      };
    }

    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "No se pudo eliminar el pedido.",
    };
  }
}
