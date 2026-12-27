/**
 * Correo autorizado como administrador de la plataforma.
 *
 * La variable de entorno ADMIN_EMAIL tiene prioridad, pero si no esta definida
 * (por ejemplo, en un entorno de Vercel donde falte la variable) se usa este
 * valor por defecto para que el panel de administracion nunca quede
 * inaccesible. La comparacion siempre se hace en minusculas.
 */
export const DEFAULT_ADMIN_EMAIL = "franc3483ofi@gmail.com";

export function getAuthorizedAdminEmail(): string {
  const fromEnv = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_ADMIN_EMAIL;
}