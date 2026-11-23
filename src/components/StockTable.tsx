"use client";

import { Spinner } from "@/components/ui";
import { ExportBar } from "@/components/ExportBar";
import { useApp } from "@/lib/app-context";
import { fmtNum, fmtTime } from "@/lib/format";
import { useStock } from "@/lib/hooks";
import { isBoss } from "@/lib/types";

export function StockTable() {
  const { me, locations, items, minimums } = useApp();
  const { stock, loaded } = useStock();
  if (!loaded) return <Spinner />;
  const locs = locations.filter((l) => isBoss(me!.role) || l.id === me!.location_id);
  const min = (loc: string, item: number) => Number(minimums.find((m) => m.location_id === loc && m.item_id === item)?.min_qty || 0);

  return (
    <>
      <ExportBar targetId="stok" filename="stok-terkini" />
      <div id="stok" className="print-area rounded-2xl bg-white border border-line overflow-x-auto">
        <div className="px-3 py-2 text-xs text-muted">Per {fmtTime(new Date().toISOString())} · merah = di bawah minimum · diperbarui otomatis</div>
        <table className="report">
          <thead>
            <tr>
              <th>Item</th>
              {locs.map((l) => (
                <th key={l.id} className="num">
                  {l.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id}>
                <td>
                  {it.name} <span className="text-xs text-muted">{it.unit}</span>
                </td>
                {locs.map((l) => {
                  const q = stock[`${l.id}:${it.id}`] ?? 0;
                  const m = min(l.id, it.id);
                  const low = (m > 0 && q < m) || q < 0;
                  return (
                    <td key={l.id} className={`num ${low ? "text-brand font-bold bg-red-50" : ""}`}>
                      {fmtNum(q)}
                      {m > 0 && <div className="text-[10px] text-muted font-normal">min {fmtNum(m)}</div>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">Angka stok tidak bisa diketik langsung. Kalau tidak sesuai fisik, owner/supervisor melakukan Stok Opname.</p>
    </>
  );
}
