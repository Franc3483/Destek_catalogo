import { createClient as createSupabaseClient } from "@supabase/supabase-js";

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
  return createSupabaseClient(supabaseUrl, supabaseServiceRoleKey);
}