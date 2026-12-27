import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "DESTEK Soluciones | Tienda Online — Compra en Mercado Libre",
  description:
    "Tienda online de DESTEK Soluciones con productos recomendados y compra directa con envío y garantía oficial en Mercado Libre.",
  icons: {
    icon: "/logo-cuadrado.jpg",
    apple: "/logo-cuadrado.jpg",
  },
  openGraph: {
    title: "DESTEK Soluciones | Tienda Online — Compra en Mercado Libre",
    description:
      "Descubre productos seleccionados por DESTEK Soluciones y compra de forma segura directamente en Mercado Libre.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="scroll-smooth">
      <body
        className={`${jakarta.className} bg-slate-50 text-slate-900 antialiased selection:bg-amber-200 selection:text-slate-900`}
      >
        {children}
      </body>
    </html>
  );
}
