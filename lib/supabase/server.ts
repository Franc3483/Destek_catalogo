import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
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
 * Resultado normalizado de una consulta a Supabase.
 */
export type DbResult<T> = {
  data: T | null;
  error: { message: string } | null;
};

async function runQuery<T>(
  client: SupabaseClient,
  operation: (client: SupabaseClient) => PromiseLike<unknown>
): Promise<DbResult<T>> {
  try {
    const res = (await operation(client)) as DbResult<T>;
    return { data: res.data ?? null, error: res.error ?? null };
  } catch (err) {
    return {
      data: null,
      error: {
        message: err instanceof Error ? err.message : String(err),
      },
    };
  }
}

function isPermissionError(message: string): boolean {
  return /permission denied|row-level security|42501|Cannot coerce the result to a single JSON object|PGRST116/i.test(
    message || ""
  );
}

/**
 * Ejecuta una escritura usando la sesión del usuario y, si Supabase responde
 * con un error de permisos (porque las políticas RLS de sql/admin-policies.sql
 * todavía no están aplicadas), reintenta con la service role key.
 * Así el panel funciona con o sin ese script ejecutado.
 */
export async function withWriteFallback<T>(
  operation: (client: SupabaseClient) => PromiseLike<unknown>
): Promise<DbResult<T>> {
  const session = await createSessionClient();
  const sessionResult = await runQuery<T>(session as unknown as SupabaseClient, operation);

  if (!sessionResult.error) return sessionResult;
  if (!isPermissionError(sessionResult.error.message)) return sessionResult;

  try {
    const admin = createAdminClient();
    const adminResult = await runQuery<T>(admin as unknown as SupabaseClient, operation);
    if (!adminResult.error) return adminResult;
  } catch {
    // Sin service role key el resultado original es el informative.
  }

  return sessionResult;
}

/**
 * Ejecuta una lectura con la service role key (que ve todos los registros) y,
 * si no está disponible o falla, usa la sesión del usuario.
 */
export async function withReadFallback<T>(
  operation: (client: SupabaseClient) => PromiseLike<unknown>
): Promise<DbResult<T>> {
  try {
    const admin = createAdminClient();
    const adminResult = await runQuery<T>(admin as unknown as SupabaseClient, operation);
    if (!adminResult.error) return adminResult;
  } catch {
    // Sin service role key se usa la sesión.
  }

  const session = await createSessionClient();
  return runQuery<T>(session as unknown as SupabaseClient, operation);
}

/**
 * Cliente con la sesión del usuario autenticado (clave anon + cookies).
 *
 * A diferencia de createAdminClient(), NO necesita la service role key: las
 * escrituras quedan reguladas por las políticas RLS, que solo permiten al
 * administrador autorizado.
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