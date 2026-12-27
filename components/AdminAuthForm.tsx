"use client";

import { useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  ArrowLeft,
  AlertCircle,
  Mail,
  UserPlus,
  KeyRound,
  CheckCircle2,
} from "lucide-react";
import {
  registerAdminUser,
  resendAdminConfirmation,
  sendAdminPasswordReset,
  type AdminAuthState,
} from "@/lib/actions/admin-auth";

type Mode = "login" | "register" | "reset";

interface AdminAuthFormProps {
  adminEmail: string;
}

export function AdminAuthForm({ adminEmail }: AdminAuthFormProps) {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState(adminEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [canResend, setCanResend] = useState(false);
  const router = useRouter();
  const [supabase] = useState(() => createBrowserClient());

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setMessage(null);
    setCanResend(false);
    setPassword("");
    setConfirmPassword("");
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    setLoading(false);
    if (authError) {
      setError(
        authError.message === "Invalid login credentials"
          ? "Credenciales incorrectas. Verifica que hayas confirmado tu correo y la contraseña."
          : authError.message
      );
      return;
    }

    router.push("/admin");
    router.refresh();
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    const formData = new FormData();
    formData.set("email", email.trim().toLowerCase());
    formData.set("password", password);
    formData.set("confirm_password", confirmPassword);

    const result: AdminAuthState = await registerAdminUser(null, formData);
    setLoading(false);

    if (!result.success) {
      setError(result.error || "No se pudo crear la cuenta de administrador.");
      setCanResend(Boolean(result.canResend));
      return;
    }

    if (result.autoLoggedIn) {
      router.push("/admin");
      router.refresh();
      return;
    }

    setMessage(
      result.message ||
        `Cuenta creada. Revisa el correo ${adminEmail} y confirma la cuenta.`
    );
    setCanResend(true);
    setPassword("");
    setConfirmPassword("");
  }

  async function handleResend() {
    setError(null);
    setMessage(null);
    setLoading(true);

    const formData = new FormData();
    formData.set("email", email.trim().toLowerCase());

    const result = await resendAdminConfirmation(null, formData);
    setLoading(false);

    if (!result.success) {
      setError(result.error || "No se pudo reenviar el correo de confirmación.");
      return;
    }
    setMessage(result.message || `Reenviamos el correo a ${adminEmail}.`);
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    const formData = new FormData();
    formData.set("email", email.trim().toLowerCase());

    const result = await sendAdminPasswordReset(null, formData);
    setLoading(false);

    if (!result.success) {
      setError(result.error || "No se pudo enviar el correo de recuperación.");
      return;
    }
    setMessage(result.message || `Enviamos el enlace a ${adminEmail}.`);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-12">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center mb-3 shadow-sm">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Acceso Administrador
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {mode === "register"
              ? "Crea la cuenta del administrador autorizado."
              : mode === "reset"
              ? "Te enviamos un enlace para restablecer la contraseña."
              : "Ingresa con el correo autorizado en Supabase Auth."}
          </p>
        </div>

        {mode !== "reset" && (
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`text-sm font-semibold rounded-lg py-2 transition-colors ${
                mode === "login"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`text-sm font-semibold rounded-xl py-2 transition-colors flex items-center justify-center gap-1.5 ${
                mode === "register"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Crear cuenta
            </button>
          </div>
        )}

        {(mode === "register" || mode === "reset") && (
          <div className="mb-5 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-800 flex items-start gap-2">
            <Mail className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              El correo autorizado como administrador es{" "}
              <strong className="break-all">{adminEmail}</strong>.{" "}
              {mode === "register"
                ? "Solo con ese correo se puede crear la cuenta y se enviará un mensaje de confirmación a esa dirección."
                : "Te enviaremos el mensaje a esa dirección."}
            </p>
          </div>
        )}

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 text-emerald-700 text-sm border border-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        )}

        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="franc3483ofi@gmail.com"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="********"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl disabled:opacity-50 transition-colors"
            >
              {loading ? "Verificando..." : "Iniciar sesión"}
            </button>
          </form>
        )}

        {mode === "register" && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="franc3483ofi@gmail.com"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres, con letras y números"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Confirmar contraseña
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="********"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              {loading ? "Creando cuenta..." : "Crear cuenta de administrador"}
            </button>
          </form>
        )}

        {mode === "reset" && (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="franc3483ofi@gmail.com"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              {loading ? "Enviando..." : "Enviar enlace de recuperación"}
            </button>
          </form>
        )}

        {canResend && mode === "register" && (
          <button
            type="button"
            onClick={handleResend}
            disabled={loading}
            className="mt-4 w-full px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            <Mail className="w-4 h-4" />
            Reenviar correo de confirmación
          </button>
        )}

        <div className="mt-6 pt-5 border-t border-slate-100 text-center space-y-3">
          {mode === "login" && (
            <button
              type="button"
              onClick={() => switchMode("reset")}
              className="text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors inline-flex items-center gap-1.5"
            >
              <KeyRound className="w-4 h-4" />
              ¿Olvidaste tu contraseña?
            </button>
          )}
          {mode === "reset" && (
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors"
            >
              Volver a iniciar sesión
            </button>
          )}
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al catálogo público
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
