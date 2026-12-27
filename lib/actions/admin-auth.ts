"use server";

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { z } from "zod";

export type AdminAuthState = {
  success: boolean;
  error?: string;
  message?: string;
  /** La cuenta quedó creada pero falta confirmar el correo. */
  needsConfirmation?: boolean;
  /** Supabase devolvió sesión (confirmación de correo desactivada en el proyecto). */
  autoLoggedIn?: boolean;
  /** El correo ya está dado de alta: se puede reenviar la confirmación. */
  canResend?: boolean;
};

const registerSchema = z
  .object({
    email: z.string().trim().min(1, "El correo es requerido").email("Correo inválido"),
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

/** Correo autorizado como administrador (único permitido). */
function getAdminEmail(): string | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return email && email.length > 0 ? email : null;
}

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

/**
 * Crea la cuenta del administrador autorizado.
 * - Solo se acepta el correo configurado en ADMIN_EMAIL.
 * - Supabase envia el correo de confirmación a esa direccion.
 */
export async function registerAdminUser(
  _prevState: AdminAuthState | null,
  formData: FormData
): Promise<AdminAuthState> {
  const adminEmail = getAdminEmail();
  if (!adminEmail) {
    return { success: false, error: "ADMIN_EMAIL no está configurado en el servidor." };
  }

  const parsed = registerSchema.safeParse({
    email: (formData.get("email") as string) || "",
    password: (formData.get("password") as string) || "",
    confirmPassword: (formData.get("confirm_password") as string) || "",
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || "Datos inválidos" };
  }

  const email = parsed.data.email.trim().toLowerCase();
  if (email !== adminEmail) {
    return {
      success: false,
      error: `Solo el correo autorizado (${adminEmail}) puede crear la cuenta de administrador.`,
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
    email,
    password: parsed.data.password,
    options: { emailRedirectTo: await getRedirectUrl("/admin/login") },
  });

  if (error) {
    if (isAlreadyRegistered(error.message)) {
      return {
        success: false,
        error: `El correo ${email} ya tiene una cuenta. Confirma el correo recibido o restablece tu contraseña.`,
        canResend: true,
      };
    }
    return { success: false, error: error.message };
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
    message: `Cuenta creada. Revisa el correo ${email} y confirma la cuenta para poder iniciar sesión.`,
  };
}

/** Reenvia el correo de confirmación al administrador autorizado. */
export async function resendAdminConfirmation(
  _prevState: AdminAuthState | null,
  formData: FormData
): Promise<AdminAuthState> {
  const adminEmail = getAdminEmail();
  if (!adminEmail) {
    return { success: false, error: "ADMIN_EMAIL no está configurado en el servidor." };
  }

  const email = ((formData.get("email") as string) || "").trim().toLowerCase();
  if (email !== adminEmail) {
    return {
      success: false,
      error: `Solo el correo autorizado (${adminEmail}) puede usar esta opción.`,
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

  const { error } = await supabase.auth.resend({ type: "signup", email });
  if (error) {
    return { success: false, error: error.message };
  }

  return {
    success: true,
    message: `Enviamos un nuevo correo de confirmación a ${email}.`,
  };
}

/** Envía el enlace de recuperación de contrasena al administrador autorizado. */
export async function sendAdminPasswordReset(
  _prevState: AdminAuthState | null,
  formData: FormData
): Promise<AdminAuthState> {
  const adminEmail = getAdminEmail();
  if (!adminEmail) {
    return { success: false, error: "ADMIN_EMAIL no está configurado en el servidor." };
  }

  const email = ((formData.get("email") as string) || "").trim().toLowerCase();
  if (email !== adminEmail) {
    return {
      success: false,
      error: `Solo el correo autorizado (${adminEmail}) puede usar esta opción.`,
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

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: await getRedirectUrl("/admin/login"),
  });
  if (error) {
    return { success: false, error: error.message };
  }

  return {
    success: true,
    message: `Enviamos un enlace de restablecimiento de contraseña a ${email}.`,
  };
}
