import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Verifica en el servidor (Server Components / Server Actions) que el usuario
 * tenga una sesión activa y coincida con ADMIN_EMAIL.
 */
export async function requireAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!supabaseUrl || !supabaseAnonKey || !adminEmail) {
    throw new Error("Configuración de autenticación incompleta en el servidor.");
  }

  const cookieStore = await cookies();

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // En Server Components/Actions de solo lectura de sesión no es necesario mutar cookies aquí.
      },
    },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || user.email?.toLowerCase() !== adminEmail) {
    throw new Error("No autorizado. Inicia sesión como administrador.");
  }

  return user;
}
