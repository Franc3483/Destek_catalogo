import { AdminAuthForm } from "@/components/AdminAuthForm";

// El correo del administrador se resuelve en el servidor y nunca se muestra
// en la interfaz.
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return <AdminAuthForm />;
}