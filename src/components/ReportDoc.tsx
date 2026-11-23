"use client";

import { useApp } from "@/lib/app-context";
import { fmtDateLong, fmtStampDoc } from "@/lib/format";

/**
 * Lembar laporan bergaya dokumen resmi (seperti kartu stok cetak):
 * judul tengah huruf besar, kop usaha, garis ganda, info periode,
 * tabel bergaris penuh, dan kolom tanda tangan.
 * Saat dicetak (PDF) / disimpan sebagai gambar, seluruh warna menjadi hitam-putih.
 */
export function ReportDoc({
  id,
  title,
  meta,
  children,
  notes,
  sign = true,
  minWidth = 560,
}: {
  id: string;
  title: string;
  /** baris info di bawah kop, mis. [["Periode", "01/11/2026 s/d 07/11/2026"], ["Lokasi", "Semua"]] */
  meta: [string, React.ReactNode][];
  children: React.ReactNode;
  notes?: React.ReactNode;
  sign?: boolean;
  minWidth?: number;
}) {
  const { me } = useApp();
  const now = new Date();
  return (
    <div className="doc-wrap rounded-2xl bg-white border border-line shadow-sm overflow-x-auto">
      <div id={id} className="print-area doc" style={{ "--doc-min": `${minWidth}px` } as React.CSSProperties}>
        <header className="doc-head">
          <div className="doc-title">{title}</div>
          <div className="doc-sub">Bakso Gepeng Mas Her</div>
          <div className="doc-addr">Dapur Utama · Outlet Putroagung · Outlet Mealhub — Surabaya</div>
        </header>

        <div className="doc-meta">
          {[...meta, ["Dicetak", fmtStampDoc(now)] as [string, React.ReactNode], ["Oleh", me?.name ?? "–"] as [string, React.ReactNode]].map(([k, v], i) => (
            <div key={i} className="doc-meta-item">
              <span className="k">{k}</span>
              <span>:</span>
              <span className="v">{v}</span>
            </div>
          ))}
        </div>

        <div className="doc-body">{children}</div>

        {notes && <div className="doc-notes">{notes}</div>}

        {sign && (
          <div className="doc-sign">
            <div className="doc-place">Surabaya, {fmtDateLong(now.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }))}</div>
            <div className="doc-sign-grid">
              <SignBox label="Dibuat oleh," name={me?.name} />
              <SignBox label="Diperiksa oleh," />
              <SignBox label="Mengetahui," name="Owner" />
            </div>
          </div>
        )}

        <footer className="doc-foot">Dokumen dari aplikasi Stok Bakso Gepeng Mas Her · stokbakgepmasher.itpio.id</footer>
      </div>
    </div>
  );
}

function SignBox({ label, name }: { label: string; name?: string }) {
  return (
    <div className="doc-signbox">
      <div>{label}</div>
      <div className="doc-signline">( {name || "........................"} )</div>
    </div>
  );
}
