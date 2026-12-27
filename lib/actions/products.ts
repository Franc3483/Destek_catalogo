"use server";

import { withReadFallback, withWriteFallback } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { describeSupabaseError } from "@/lib/errors";
import { productSchema, slugify, type ProductInput } from "@/lib/validations";
import { revalidatePath } from "next/cache";

export type ActionState = {
  success: boolean;
  error?: string;
  data?: unknown;
};

type ToggleField = "is_active" | "is_featured";

function parseProductFormData(formData: FormData): ProductInput {
  return {
    title: (formData.get("title") as string) || "",
    category_id: (formData.get("category_id") as string) || null,
    short_description: (formData.get("short_description") as string) || null,
    price_ref: (formData.get("price_ref") as string) || null,
    currency: (formData.get("currency") as string) || "MXN",
    image_url: (formData.get("image_url") as string) || null,
    affiliate_url: (formData.get("affiliate_url") as string) || "",
    badge_text: (formData.get("badge_text") as string) || null,
    is_featured: formData.get("is_featured") === "on",
    is_active: formData.get("is_active") === "on",
    sort_order: parseInt((formData.get("sort_order") as string) || "0", 10) || 0,
  };
}

async function ensureUniqueSlug(baseSlug: string, excludeId?: string): Promise<string> {
  const cleanBase = baseSlug || "producto";
  let candidate = cleanBase;
  let counter = 2;

  while (counter < 20) {
    const { data } = await withReadFallback<{ id: string } | null>((supabase) => {
      let query = supabase.from("products").select("id").eq("slug", candidate);
      if (excludeId) {
        query = query.neq("id", excludeId);
      }
      return query.maybeSingle();
    });
    if (!data) return candidate;
    candidate = `${cleanBase}-${counter}`;
    counter++;
  }

  return `${cleanBase}-${Date.now().toString(36)}`;
}

export async function createProduct(
  _prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  const raw = parseProductFormData(formData);
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error:
        parsed.error.errors.map((e) => e.message).join(" / ") ||
        "Datos inválidos",
    };
  }

  const values = parsed.data;
  const slug = await ensureUniqueSlug(slugify(values.title));

  const { data, error } = await withWriteFallback<typeof values>((supabase) =>
    supabase
      .from("products")
      .insert({
        ...values,
        slug,
        price_ref: values.price_ref ? parseFloat(values.price_ref) : null,
        category_id: values.category_id || null,
      })
      .select()
      .single()
  );

  if (error) {
    return { success: false, error: describeSupabaseError(error.message, "Error al crear producto") };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true, data };
}

export async function updateProduct(
  id: string,
  _prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  const raw = parseProductFormData(formData);
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error:
        parsed.error.errors.map((e) => e.message).join(" / ") ||
        "Datos inválidos",
    };
  }

  const values = parsed.data;
  const slug = await ensureUniqueSlug(slugify(values.title), id);

  const { data, error } = await withWriteFallback<typeof values>((supabase) =>
    supabase
      .from("products")
      .update({
        ...values,
        slug,
        price_ref: values.price_ref ? parseFloat(values.price_ref) : null,
        category_id: values.category_id || null,
      })
      .eq("id", id)
      .select()
      .single()
  );

  if (error) {
    return { success: false, error: describeSupabaseError(error.message, "Error al actualizar producto") };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true, data };
}

export async function toggleProduct(
  id: string,
  field: ToggleField
): Promise<ActionState> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  const { data: current, error: fetchError } = await withReadFallback<{
    is_active: boolean;
    is_featured: boolean;
  } | null>((supabase) =>
    supabase
      .from("products")
      .select("is_active, is_featured")
      .eq("id", id)
      .single()
  );

  if (fetchError || !current) {
    return { success: false, error: "Producto no encontrado" };
  }

  const currentValues = current as { [K in ToggleField]: boolean };

  const { error } = await withWriteFallback<unknown>((supabase) =>
    supabase
      .from("products")
      .update({ [field]: !currentValues[field] })
      .eq("id", id)
      .select("id")
      .single()
  );

  if (error) {
    return { success: false, error: describeSupabaseError(error.message) };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true };
}

export async function deleteProduct(id: string): Promise<ActionState> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  const { error } = await withWriteFallback<unknown>((supabase) =>
    supabase.from("products").delete().eq("id", id).select("id").single()
  );

  if (error) {
    return { success: false, error: describeSupabaseError(error.message) };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true };
}

export async function toggleProductField(formData: FormData): Promise<void> {
  const id = formData.get("id") as string;
  const field = formData.get("field") as string;
  if (!id || (field !== "is_active" && field !== "is_featured")) {
    return;
  }
  await toggleProduct(id, field);
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  const id = formData.get("id") as string;
  if (!id) return;
  await deleteProduct(id);
}
