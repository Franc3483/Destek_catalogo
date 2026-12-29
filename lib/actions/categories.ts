"use server";

import { withWriteFallback } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { describeSupabaseError } from "@/lib/errors";
import { categorySchema, slugify, type CategoryInput } from "@/lib/validations";
import { revalidatePath } from "next/cache";

export type CategoryActionState = {
  success: boolean;
  error?: string;
  data?: unknown;
};

export async function createCategory(
  _prevState: CategoryActionState | null,
  formData: FormData
): Promise<CategoryActionState> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  const name = (formData.get("name") as string) || "";
  const rawSlug = (formData.get("slug") as string) || "";

  const raw: CategoryInput = {
    name,
    slug: rawSlug.trim() || slugify(name),
    sort_order: parseInt((formData.get("sort_order") as string) || "0", 10) || 0,
  };

  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error:
        parsed.error.errors.map((e) => e.message).join(" / ") ||
        "Datos inválidos",
    };
  }

  const { data, error } = await withWriteFallback<typeof parsed.data>((supabase) =>
    supabase
      .from("categories")
      .insert(parsed.data)
      .select()
      .single()
  );

  if (error) {
    return { success: false, error: describeSupabaseError(error.message, "Error al crear categoría") };
  }

  revalidatePath("/");
  revalidatePath("/admin", "layout");
  return { success: true, data };
}

export async function updateCategory(
  id: string,
  _prevState: CategoryActionState | null,
  formData: FormData
): Promise<CategoryActionState> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  const name = (formData.get("name") as string) || "";
  const rawSlug = (formData.get("slug") as string) || "";

  const raw: CategoryInput = {
    name,
    slug: rawSlug.trim() || slugify(name),
    sort_order: parseInt((formData.get("sort_order") as string) || "0", 10) || 0,
  };

  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error:
        parsed.error.errors.map((e) => e.message).join(" / ") ||
        "Datos inválidos",
    };
  }

  const { data, error } = await withWriteFallback<typeof parsed.data>((supabase) =>
    supabase
      .from("categories")
      .update(parsed.data)
      .eq("id", id)
      .select()
      .single()
  );

  if (error) {
    return { success: false, error: describeSupabaseError(error.message, "Error al actualizar categoría") };
  }

  revalidatePath("/");
  revalidatePath("/admin", "layout");
  return { success: true, data };
}

export async function deleteCategory(id: string): Promise<CategoryActionState> {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }

  const { error } = await withWriteFallback<unknown>((supabase) =>
    supabase.from("categories").delete().eq("id", id)
  );

  if (error) {
    return { success: false, error: describeSupabaseError(error.message) };
  }

  revalidatePath("/");
  revalidatePath("/admin", "layout");
  return { success: true };
}
