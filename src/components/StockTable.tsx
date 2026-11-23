"use client";

import { ExportBar } from "@/components/ExportBar";
import { ReportDoc } from "@/components/ReportDoc";
import { Spinner } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { fmtNum } from "@/lib/format";
import { useStock } from "@/lib/hooks";
import { isBoss } from "@/lib/types";

export function StockTable({ formal = false }: { formal?: boolean }) {
  const { me, locations, items, minimums } = useApp();
  const { stock, loaded } = useStock();
  if (!loaded) return <Spinner />;
  const locs = locations.filter((l) => isBoss(me!.role) || l.id === me!.location_id);
  const min = (loc: string, item: number) => Number(minimums.find((m) => m.location_id === loc && m.item_id === item)?.min_qty || 0);
  const lowCount = items.reduce(
    (a, it) => a + locs.filter((l) => { const q = stock[`${l.id}:${it.id}`] ?? 0; const m = min(l.id, it.id); return (m > 0 && q < m) || q < 0; }).length,
    0,
  );

  return (
    <>
      <ExportBar targetId="stok" filename="laporan-stok" />
      <ReportDoc
        id="stok"
        title="Laporan Posisi Stok"
        sign={formal}
        minWidth={locs.length > 1 ? 560 : 360}
        meta={[
          ["Lokasi", locs.length > 1 ? "Semua lokasi" : locs[0]?.name],
          ["Jumlah item", `${items.length} item`],
          ["Di bawah minimum", `${lowCount} baris`],
          ["Sifat data", "Terkini (otomatis)"],
        ]}
        notes={
          <>
            Keterangan: angka bertanda <b className="flag">*</b> berada di bawah batas minimum atau minus. “min” = batas minimum lokasi
            tersebut. Angka stok tidak bisa diubah langsung; koreksi hanya lewat Stok Opname.
          </>
        }
      >
        <table className="doc-table">
          <thead>
            <tr>
              <th>No</th>
              <th>Nama Barang</th>
              <th>Satuan</th>
              {locs.map((l) => (
                <th key={l.id}>{l.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => (
              <tr key={it.id}>
                <td className="no">{idx + 1}</td>
                <td>{it.name}</td>
                <td className="c">{it.unit}</td>
                {locs.map((l) => {
                  const q = stock[`${l.id}:${it.id}`] ?? 0;
                  const m = min(l.id, it.id);
                  const low = (m > 0 && q < m) || q < 0;
                  return (
                    <td key={l.id} className="num">
                      <span className={low ? "flag" : undefined}>
                        {fmtNum(q)}
                        {low && "*"}
                      </span>
                      {m > 0 && <div className="sm">min {fmtNum(m)}</div>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ReportDoc>
    </>
  );
}
