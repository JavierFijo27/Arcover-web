import type { Metadata, Viewport } from "next";
import { Ysabeau, Ysabeau_Office } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { interfaz, negocio, seo } from "@/content/site";
import { guionInicial } from "@/lib/guion-inicial";
import "./globals.css";

const titulo = Ysabeau({ subsets: ["latin"], variable: "--fuente-titulo" });
// La misma letra con cifras alineadas, para que las medidas no bailen al cambiar.
const texto = Ysabeau_Office({ subsets: ["latin"], variable: "--fuente-texto" });

export const metadata: Metadata = {
  title: { default: seo.titulo, template: `%s | ${negocio.nombre}` },
  description: seo.descripcion,
  metadataBase: negocio.url ? new URL(negocio.url) : undefined,
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: negocio.nombre,
    title: seo.titulo,
    description: seo.descripcion,
  },
};

export const viewport: Viewport = { themeColor: "#0f0f0f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-ES" className={`${titulo.variable} ${texto.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: guionInicial }} />
        <a
          href="#contenido"
          className="fixed left-margen top-2 z-50 -translate-y-20 bg-plata px-4 py-3 text-negro focus:translate-y-0"
        >
          {interfaz.saltar}
        </a>
        <Header />
        <main id="contenido">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
