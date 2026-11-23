import type { NextConfig } from "next";
import { version } from "./package.json";

// Static export: hasilnya folder `out/` yang di-hosting di Cloudflare (gratis).
// Semua data diambil langsung dari Supabase di browser, keamanan dijaga RLS + fungsi rpc_*.
const nextConfig: NextConfig = {
  output: "export",
  // Nomor versi aplikasi (dari package.json), tampil di bawah setiap halaman
  env: { NEXT_PUBLIC_APP_VERSION: version },
  trailingSlash: true,
  images: { unoptimized: true },
  // Sembunyikan bulatan "N" (indikator dev Next.js) di pojok kiri bawah saat development
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
