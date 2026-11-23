"use client";

import { toPng } from "html-to-image";
import { useState } from "react";

/** Tombol ekspor ke gambar (PNG) dan PDF (lewat Print → Simpan sebagai PDF). Hasil hitam-putih. Tidak ada Excel agar data tidak bisa diubah. */
export function ExportBar({ targetId, filename }: { targetId: string; filename: string }) {
  const [busy, setBusy] = useState(false);

  async function png() {
    const el = document.getElementById(targetId);
    if (!el) return;
    setBusy(true);
    el.classList.add("bw", "exporting");
    try {
      const url = await toPng(el, { backgroundColor: "#ffffff", pixelRatio: 2, style: { overflow: "visible" }, width: el.scrollWidth, height: el.scrollHeight });
      const name = `${filename}-${new Date().toISOString().slice(0, 10)}.png`;
      // Di HP: coba bagikan langsung (WA, dll). Kalau tidak bisa, unduh.
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: name }).catch(() => {});
      } else {
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        a.click();
      }
    } finally {
      el.classList.remove("bw", "exporting");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 no-print">
      <button
        onClick={png}
        disabled={busy}
        className="min-h-11 px-4 rounded-full bg-white border border-line font-semibold text-sm cursor-pointer hover:bg-cream transition-colors disabled:opacity-50"
      >
        {busy ? "Membuat gambar…" : "🖼️ Simpan Gambar"}
      </button>
      <button
        onClick={() => window.print()}
        className="min-h-11 px-4 rounded-full bg-ink text-white font-semibold text-sm cursor-pointer hover:bg-black transition-colors"
      >
        📄 Simpan PDF
      </button>
      <span className="text-xs text-muted">Hasil cetak hitam-putih, siap print.</span>
    </div>
  );
}
