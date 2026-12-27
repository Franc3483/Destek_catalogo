import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/**
 * Cliente de Supabase con la clave ANON (pública).
 * Se usa en Server Components para lecturas públicas protegidas por RLS.
 * NEXT_PUBLIC_SUPABASE_ANON_KEY es segura de usar en el servidor.
 */
export function createClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY en las variables de entorno."
    );
  }
  return createSupabaseClient(supabaseUrl, supabaseAnonKey);
}

/**
 * Cliente de Supabase con la clave SERVICE_ROLE.
 * SOLO para usar en el servidor (Server Actions y Route Handlers).
 * Saltará RLS. Nunca exponer esta clave al cliente ni usarla en el navegador.
 */
export function createAdminClient() {
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en las variables de entorno."
    );
  }
  if (supabaseServiceRoleKey.startsWith("sb_publishable_")) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY contiene una clave PÚBLICA (sb_publishable_...). Debe ser la Secret key (sb_secret_...) del proyecto Supabase."
    );
  }
  return createSupabaseClient(supabaseUrl, supabaseServiceRoleKey);
}

/**
 * Cliente con la sesión del usuario autenticado (clave anon + cookies).
 *
 * A diferencia de createAdminClient(), NO necesita la service role key: las
 * escrituras quedan reguladas por las políticas RLS, que solo permiten al
 * administrador autorizado. Es el mecanismo que usa el panel para crear y
 * editar productos y categorías.
 */
export async function createSessionClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY en las variables de entorno."
    );
  }

  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        try {
          cookiesToSet.forEach(({ name, value }) => cookieStore.set(name, value));
        } catch {
          // En Server Components la cookie store es de solo lectura: se ignora.
        }
      },
    },
  });
}