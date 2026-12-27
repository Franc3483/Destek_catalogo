"use server";

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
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
/**
 * Si hay una service role key valida, usa la admin API de Supabase para
 * crear/actualizar la cuenta y confirmarla, de modo que el administrador
 * pueda entrar de inmediato sin depender del servicio de correo de Supabase.
 * Si la key no existe o no es valida, devuelve `signedIn: false` y se usa el
 * flujo publico (correo de confirmacion).
 */
async function ensureAdminAccountWithServiceRole(
  email: string,
  password: string
): Promise<{ ok: true; signedIn: boolean } | { ok: false; error: string }> {
  const env = getSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env || !serviceKey) return { ok: true, signedIn: false };

  const admin = createSupabaseClient(env.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: listData, error: listError } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listError) return { ok: false, error: listError.message };

  const existing = listData?.users?.find(
    (u) => u.email?.trim().toLowerCase() === email
  );

  if (existing) {
    const { error: updateError } = await admin.auth.admin.updateUserById(
      existing.id,
      { password, email_confirm: true }
    );
    if (updateError) return { ok: false, error: updateError.message };
  } else {
    const { error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (createError) return { ok: false, error: createError.message };
  }

  return { ok: true, signedIn: true };
}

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

  // Camino preferente: admin API de Supabase (cuenta confirmada y acceso
  // inmediato). Si la service role key no es valida, se cae al flujo publico
  // con correo de confirmacion.
  const serviceResult = await ensureAdminAccountWithServiceRole(
    email,
    parsed.data.password
  );
  if (!serviceResult.ok) {
    console.warn(
      "No se pudo usar la admin API de Supabase, se usara el flujo de correo:",
      serviceResult.error
    );
  } else if (serviceResult.signedIn) {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });
    if (!signInError) {
      return {
        success: true,
        autoLoggedIn: true,
        message: "Cuenta de administrador creada y sesión iniciada.",
      };
    }
  }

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
