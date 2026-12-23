import Link from "next/link";
import { SignOutButton } from "@/components/SignOutButton";
import { LayoutDashboard, ExternalLink } from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-100/80">
      <nav className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center">
        <div className="flex items-center gap-6">
          <Link
            href="/admin"
            className="flex items-center gap-2 font-extrabold text-slate-900 tracking-tight"
          >
            <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              <LayoutDashboard className="w-4 h-4" />
            </span>
            <span>Admin OfertasML</span>
          </Link>

          <Link
            href="/"
            target="_blank"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 bg-slate-100 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
          >
            <span>Ver catálogo público</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <SignOutButton />
        </div>
      </nav>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="py-6 border-t border-slate-200 text-xs text-slate-400 text-center">
        Catálogo de Afiliados &bull; Panel protegido por Supabase Auth
      </footer>
    </div>
  );
}
