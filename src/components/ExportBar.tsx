"use client";

import { toPng } from "html-to-image";
import { useState } from "react";

/** Tombol ekspor ke gambar (PNG) dan PDF (lewat Print → Simpan sebagai PDF). Tidak ada Excel agar data tidak bisa diubah. */
export function ExportBar({ targetId, filename }: { targetId: string; filename: string }) {
  const [busy, setBusy] = useState(false);

  async function png() {
    const el = document.getElementById(targetId);
    if (!el) return;
    setBusy(true);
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
      setBusy(false);
    }
  }

  return (
    <div className="flex gap-2 no-print">
      <button onClick={png} disabled={busy} className="flex-1 min-h-11 rounded-xl bg-white border border-line font-semibold text-sm">
        {busy ? "Membuat gambar…" : "🖼️ Simpan Gambar"}
      </button>
      <button onClick={() => window.print()} className="flex-1 min-h-11 rounded-xl bg-white border border-line font-semibold text-sm">
        📄 Simpan PDF
      </button>
    </div>
  );
}
