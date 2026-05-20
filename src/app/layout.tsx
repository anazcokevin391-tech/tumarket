import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TúMarket — Sistema de Ventas",
  description: "Sistema de ventas y POS para TúMarket, Región del Biobío",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className={`${geist.className} h-full bg-gray-50`}>{children}</body>
    </html>
  );
}
