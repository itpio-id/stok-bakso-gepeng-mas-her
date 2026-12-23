import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/app-context";
import { SwRegister } from "@/components/SwRegister";
import { APP_URL, MAKER_ID, MAKER_URL } from "@/lib/site";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "@id": `${APP_URL}/#app`,
  name: "Stok Bakso Gepeng Mas Her",
  url: `${APP_URL}/`,
  description: "Aplikasi web internal untuk pencatatan stok bahan Bakso Gepeng Mas Her, dibuat oleh ITPIO.",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "id-ID",
  creator: { "@type": "ProfessionalService", "@id": MAKER_ID, name: "ITPIO", alternateName: "IT Partner In One", url: MAKER_URL },
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  alternates: { canonical: "./" },
  authors: [{ name: "ITPIO", url: MAKER_URL }],
  creator: "ITPIO (itpio.id)",
  title: "Stok Bakso Gepeng Mas Her",
  description: "Aplikasi pencatatan stok bahan Bakso Gepeng Mas Her untuk dapur dan outlet. Made by itpio.id",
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
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <AppProvider>{children}</AppProvider>
        <SwRegister />
      </body>
    </html>
  );
}
