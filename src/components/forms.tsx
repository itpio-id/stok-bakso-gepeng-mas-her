"use client";

import { useApp } from "@/lib/app-context";
import { fmtDate, fmtNum } from "@/lib/format";
import type { Item } from "@/lib/types";
import { Field, Hint, inputCls } from "./ui";

export type Qty = Record<number, string>;

/** Ubah {item_id: "12"} → [{item_id, qty}] (yang terisi saja, atau semua kalau includeEmpty) */
export function toLines(q: Qty, extra?: Record<number, Record<string, string>>) {
  return Object.entries(q)
    .filter(([, v]) => v !== "" && v !== undefined)
    .map(([k, v]) => ({ item_id: Number(k), qty: Number(String(v).replace(",", ".")), ...(extra?.[Number(k)] || {}) }));
}

/** Daftar item dengan kolom jumlah — dipakai di produksi, order, sisa, rusak, opname */
export function ItemQtyList({
  value,
  onChange,
  items,
  info,
  hint,
  placeholder = "0",
  highlight,
}: {
  value: Qty;
  onChange: (q: Qty) => void;
  items?: Item[];
  /** teks kecil di bawah nama item, mis. "Stok: 120" */
  info?: (it: Item) => React.ReactNode;
  hint?: string;
  placeholder?: string;
  /** beri warna merah pada baris tertentu */
  highlight?: (it: Item) => boolean;
}) {
  const app = useApp();
  const list = items || app.items;
  return (
    <div className="divide-y divide-line rounded-2xl bg-white border border-line">
      {hint && <div className="px-4 py-2 bg-cream/60 rounded-t-2xl"><Hint>{hint}</Hint></div>}
      {list.map((it) => (
        <div key={it.id} className={`flex items-center gap-3 px-4 py-2 ${highlight?.(it) ? "bg-red-50" : ""}`}>
          <div className="flex-1 min-w-0">
            <div className="font-semibold leading-tight">{it.name}</div>
            {info && <div className="text-xs text-muted">{info(it)}</div>}
          </div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="w-24 min-h-11 rounded-lg border border-line px-2 text-right text-lg focus:outline-none focus:ring-2 focus:ring-gold"
              placeholder={placeholder}
              value={value[it.id] ?? ""}
              onChange={(e) => onChange({ ...value, [it.id]: e.target.value })}
              aria-label={`Jumlah ${it.name}`}
            />
            <span className="w-8 text-xs text-muted">{it.unit}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function LocationSelect({
  value,
  onChange,
  kind,
  label = "Lokasi",
  hint,
}: {
  value: string;
  onChange: (v: string) => void;
  kind?: "outlet" | "dapur";
  label?: string;
  hint?: string;
}) {
  const { locations } = useApp();
  return (
    <Field label={label} hint={hint}>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        {locations
          .filter((l) => !kind || l.kind === kind)
          .map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
      </select>
    </Field>
  );
}

/** Tanggal otomatis. Hanya owner yang bisa mengganti. */
export function BizDate({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { me } = useApp();
  if (me?.role !== "owner")
    return (
      <div className="text-sm">
        Tanggal: <b>{fmtDate(value || me!.today)}</b>
        <Hint>Tanggal terisi otomatis (hari berganti jam 04.00 pagi).</Hint>
      </div>
    );
  return (
    <Field label="Tanggal" hint="Otomatis hari ini. Owner boleh mengganti untuk input yang terlewat.">
      <input type="date" className={inputCls} value={value} max={me.today} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function stockInfo(stock: Record<string, number>, loc: string) {
  return (it: Item) => `Stok sistem: ${fmtNum(stock[`${loc}:${it.id}`] ?? 0)} ${it.unit}`;
}
