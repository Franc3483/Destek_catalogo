/**
 * Traduce los errores de Supabase a un mensaje accionable para el panel.
 * Los errores de permisos son los más frecuentes al montar el proyecto y la
 * causa casi siempre es que falta ejecutar sql/admin-policies.sql (GRANT +
 * políticas RLS) en el SQL Editor de Supabase.
 */
export function describeSupabaseError(
  message: string | null | undefined,
  fallback = "Ocurrió un error inesperado de Supabase."
): string {
  const text = (message || "").trim();

  if (!text) return fallback;

  if (/permission denied for table/i.test(text)) {
    return `${text}. Permisos insuficientes en Supabase: ejecuta sql/admin-policies.sql (GRANT + políticas RLS) en el SQL Editor.`;
  }

  if (/row-level security|violates row-level/i.test(text)) {
    return `${text}. La política RLS bloqueó la operación: revisa sql/admin-policies.sql en el SQL Editor de Supabase.`;
  }

  if (/duplicate key|already exists/i.test(text)) {
    return `Ya existe un registro con ese valor. ${text}`;
  }

  if (/invalid api key|jwt|401|unauthorized/i.test(text)) {
    return `${text}. La clave de Supabase no es válida: revisa NEXT_PUBLIC_SUPABASE_URL y las claves en el servidor.`;
  }

  return text;
}