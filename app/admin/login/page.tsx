import { AdminAuthForm } from "@/components/AdminAuthForm";
import { getAuthorizedAdminEmail } from "@/lib/admin-config";

// El correo autorizado se lee en cada request para respetar el valor vigente
// de ADMIN_EMAIL en el servidor (no queda "horneado" en el build).
export const dynamic = "force-dynamic";

export default function LoginPage() {
  const adminEmail = getAuthorizedAdminEmail();

  return <AdminAuthForm adminEmail={adminEmail} />;
}