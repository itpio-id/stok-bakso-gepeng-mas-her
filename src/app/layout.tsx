import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/app-context";
import { SwRegister } from "@/components/SwRegister";

export const metadata: Metadata = {
  title: "Stok Bakso Gepeng Mas Her",
  description: "Pencatatan stok bahan Dapur Utama, Putroagung, dan Mealhub",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/icon-192.png", type: "image/png" }], apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Stok Mas Her", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#141414",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      {/* suppressHydrationWarning: ekstensi browser (mis. pengelola password/terjemahan) menambah atribut di <body> sebelum React aktif */}
      <body className="antialiased" suppressHydrationWarning>
        <AppProvider>{children}</AppProvider>
        <SwRegister />
      </body>
    </html>
  );
}
