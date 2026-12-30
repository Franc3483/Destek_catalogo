"use server";

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { getAuthorizedAdminEmail } from "@/lib/admin-config";

export type AdminAuthState = {
  success: boolean;
  error?: string;
  message?: string;
  /** La cuenta quedó creada pero falta confirmar el correo. */
  needsConfirmation?: boolean;
  /** Supabase devolvió sesión (confirmacion de correo desactivada en el proyecto). */
  autoLoggedIn?: boolean;
  /** El correo ya esta dado de alta: se puede reenviar la confirmación. */
  canResend?: boolean;
};

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Ingresa un correo electrónico válido");

const registerSchema = z
  .object({
    email: emailSchema,
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres")
      .refine((v) => /[A-Za-z]/.test(v), "La contraseña debe incluir al menos una letra")
      .refine((v) => /\d/.test(v), "La contraseña debe incluir al menos un número"),
    confirmPassword: z.string().min(1, "Confirma la contraseña"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

async function getRedirectUrl(path: string): Promise<string> {
  const h = await headers();
  const host = h.get("host");
  const origin = h.get("origin") || (host ? `https://${host}` : "");
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || origin;
  return base ? `${base}${path}` : path;
}

function isAlreadyRegistered(message: string): boolean {
  return /already\s+(registered|been\s+registered|exists|been\s+created)/i.test(message);
}

function getSupabaseEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

function getAdminEmail(): string {
  return getAuthorizedAdminEmail();
}

/**
 * Crea la cuenta únicamente si el correo enviado coincide con el administrador
 * configurado en el servidor (ADMIN_EMAIL o DEFAULT_ADMIN_EMAIL).
 *
 * Nunca usa SUPABASE_SERVICE_ROLE_KEY desde este formulario público: no crea
 * ni sobrescribe contraseñas de cuentas existentes y siempre delega al flujo
 * normal de registro y confirmación por correo de Supabase Auth.
 */
export async function registerAdminUser(
  _prevState: AdminAuthState | null,
  formData: FormData
): Promise<AdminAuthState> {
  const parsed = registerSchema.safeParse({
    email: (formData.get("email") as string) || "",
    password: (formData.get("password") as string) || "",
    confirmPassword: (formData.get("confirm_password") as string) || "",
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || "Datos inválidos" };
  }

  const adminEmail = getAdminEmail();
  if (parsed.data.email !== adminEmail) {
    return {
      success: false,
      error: "Este correo no está autorizado para crear una cuenta de administrador.",
    };
  }

  const env = getSupabaseEnv();
  if (!env) {
    return { success: false, error: "Supabase no está configurado en el servidor." };
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });

  const { data, error } = await supabase.auth.signUp({
    email: adminEmail,
    password: parsed.data.password,
    options: { emailRedirectTo: await getRedirectUrl("/admin/login") },
  });

  if (error) {
    if (isAlreadyRegistered(error.message)) {
      return {
        success: false,
        error:
          "El administrador ya tiene una cuenta. Confirma el correo recibido o usa '¿Olvidaste tu contraseña?'.",
        canResend: true,
      };
    }
    return { success: false, error: error.message };
  }

  // Cuando la confirmación de correo está activa y el usuario ya existe,
  // Supabase devuelve un usuario ofuscado con `identities: []` en vez de error.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return {
      success: false,
      error:
        "El administrador ya tiene una cuenta registrada. Inicia sesión o usa '¿Olvidaste tu contraseña?'.",
      canResend: true,
    };
  }

  if (data.session) {
    return {
      success: true,
      autoLoggedIn: true,
      message: "Cuenta de administrador creada y sesión iniciada.",
    };
  }

  return {
    success: true,
    needsConfirmation: true,
    message:
      "Cuenta creada. Revisa tu bandeja de entrada para confirmar el correo antes de iniciar sesión.",
  };
}

/** Reenvia el correo de confirmación al administrador configurado. */
export async function resendAdminConfirmation(
  _prevState: AdminAuthState | null,
  formData: FormData
): Promise<AdminAuthState> {
  const parsedEmail = emailSchema.safeParse((formData.get("email") as string) || "");
  if (!parsedEmail.success) {
    return { success: false, error: parsedEmail.error.errors[0]?.message || "Correo inválido" };
  }

  const adminEmail = getAdminEmail();
  if (parsedEmail.data !== adminEmail) {
    return {
      success: false,
      error: "Este correo no está autorizado como administrador.",
    };
  }

  const env = getSupabaseEnv();
  if (!env) {
    return { success: false, error: "Supabase no está configurado en el servidor." };
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {},
    },
  });

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: adminEmail,
    options: { emailRedirectTo: await getRedirectUrl("/admin/login") },
  });
  if (error) {
    return { success: false, error: error.message };
  }

  return {
    success: true,
    message: "Enviamos un nuevo correo de confirmación al administrador.",
  };
}

/** Envia el enlace de recuperación de contraseña al administrador configurado. */
export async function sendAdminPasswordReset(
  _prevState: AdminAuthState | null,
  formData: FormData
): Promise<AdminAuthState> {
  const parsedEmail = emailSchema.safeParse((formData.get("email") as string) || "");
  if (!parsedEmail.success) {
    return { success: false, error: parsedEmail.error.errors[0]?.message || "Correo inválido" };
  }

  const adminEmail = getAdminEmail();
  if (parsedEmail.data !== adminEmail) {
    return {
      success: false,
      error: "Este correo no está autorizado como administrador.",
    };
  }

  const env = getSupabaseEnv();
  if (!env) {
    return { success: false, error: "Supabase no está configurado en el servidor." };
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {},
    },
  });

  const { error } = await supabase.auth.resetPasswordForEmail(adminEmail, {
    redirectTo: await getRedirectUrl("/admin/login"),
  });
  if (error) {
    return { success: false, error: error.message };
  }

  return {
    success: true,
    message: "Enviamos un enlace de restablecimiento al correo del administrador.",
  };
}
