import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "OfertasML | Catálogo Curado de Afiliados Mercado Libre",
  description:
    "Selección curada de productos recomendados y ofertas verificadas con enlace directo a Mercado Libre.",
  openGraph: {
    title: "OfertasML | Catálogo Curado de Afiliados Mercado Libre",
    description:
      "Descubre productos seleccionados con enlace directo y seguro a Mercado Libre.",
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
