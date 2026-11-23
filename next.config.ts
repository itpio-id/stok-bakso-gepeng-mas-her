import type { NextConfig } from "next";

// Static export: hasilnya folder `out/` yang di-hosting di Cloudflare (gratis).
// Semua data diambil langsung dari Supabase di browser, keamanan dijaga RLS + fungsi rpc_*.
const nextConfig: NextConfig = {
  output: "export",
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
