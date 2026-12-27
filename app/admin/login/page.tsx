import { AdminAuthForm } from "@/components/AdminAuthForm";

// El correo autorizado se lee en cada request para respetar el valor vigente
// de ADMIN_EMAIL en el servidor (no queda "horneado" en el build).
export const dynamic = "force-dynamic";

export default function LoginPage() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "";

  return <AdminAuthForm adminEmail={adminEmail} />;
}