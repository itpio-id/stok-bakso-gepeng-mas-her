"use client";

import { useRef } from "react";
import { useApp } from "@/lib/app-context";
import { fmtDate, fmtNum } from "@/lib/format";
import type { Item } from "@/lib/types";
import { Field, Hint, inputCls } from "./ui";

export type Qty = Record<number, string>;

/** Ubah {item_id: "12"} → [{item_id, qty}] (yang terisi saja) */
export function toLines(q: Qty, extra?: Record<number, Record<string, string>>) {
  return Object.entries(q)
    .filter(([, v]) => v !== "" && v !== undefined)
    .map(([k, v]) => ({ item_id: Number(k), qty: Number(String(v).replace(",", ".")), ...(extra?.[Number(k)] || {}) }));
}

const isFilled = (v: string | undefined) => v !== undefined && v !== "";

/* ------------------------------------------------------------------
   Tata letak form input:
   - Laptop: daftar barang di kiri (grid 2–3 kolom), panel kanan berisi
     pengaturan, ringkasan seperti struk, dan tombol simpan (menempel).
   - HP: pengaturan di atas, barang 2 kolom, tombol simpan menempel di
     bawah (di atas menu bawah) supaya tidak perlu scroll ke ujung.
------------------------------------------------------------------- */
export function FormLayout({
  top,
  items,
  bottom,
  summary,
  submit,
  status,
}: {
  /** pengaturan sebelum mengisi barang: lokasi, tanggal, jenis */
  top?: React.ReactNode;
  /** daftar barang */
  items: React.ReactNode;
  /** isian setelah barang: catatan, centang */
  bottom?: React.ReactNode;
  /** ringkasan (laptop) */
  summary?: React.ReactNode;
  /** tombol simpan */
  submit: React.ReactNode;
  /** teks singkat di bar bawah HP, mis. "3 barang diisi" */
  status?: React.ReactNode;
}) {
  return (
    <div className="grid gap-4 md:gap-6 md:grid-cols-[minmax(0,1fr)_320px] lg:grid-cols-[minmax(0,1fr)_360px] md:items-start">
      {/* panel kanan (laptop): menempel saat scroll; kalau lebih tinggi dari layar, panel bisa digulir dan tombol simpan tetap terlihat */}
      <aside className="space-y-4 md:col-start-2 md:row-start-1 md:sticky md:top-20 md:max-h-[calc(100dvh-6rem)] md:overflow-y-auto md:overscroll-contain md:pr-1 md:-mr-1">
        {top && <div className="space-y-4">{top}</div>}
        <div className="hidden md:block space-y-4">
          {bottom}
          {summary}
          <div className="sticky bottom-0 pt-2 pb-1 bg-gradient-to-t from-cream via-cream to-transparent">{submit}</div>
        </div>
      </aside>
      <section className="min-w-0 md:col-start-1 md:row-start-1">{items}</section>
      {bottom && <div className="space-y-4 md:hidden">{bottom}</div>}

      {/* bar simpan menempel di HP */}
      <div
        className="md:hidden fixed inset-x-0 z-20 bg-white/95 backdrop-blur border-t border-line shadow-[0_-4px_14px_rgba(0,0,0,0.06)] no-print"
        style={{ bottom: "calc(60px + env(safe-area-inset-bottom))" }}
      >
        <div className="max-w-3xl mx-auto px-4 py-2 flex items-center gap-3">
          {status && <div className="text-xs text-muted leading-tight min-w-0 flex-1">{status}</div>}
          <div className={status ? "shrink-0" : "flex-1"}>{submit}</div>
        </div>
      </div>
      <div className="h-16 md:hidden" aria-hidden />
    </div>
  );
}

/** Ringkasan bergaya struk: barang yang sudah diisi beserta jumlahnya */
export function Summary({
  title = "Ringkasan",
  lines,
  empty = "Belum ada jumlah yang diisi.",
  footer,
}: {
  title?: string;
  lines: { label: string; value: string; tone?: "red" | "green" }[];
  empty?: string;
  footer?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white border border-line overflow-hidden">
      <div className="px-4 py-2.5 bg-ink text-white flex items-center justify-between">
        <span className="font-bold text-sm">{title}</span>
        <span className="text-xs text-gold font-bold">{lines.length} barang</span>
      </div>
      {lines.length === 0 ? (
        <p className="px-4 py-4 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="px-4 py-2 max-h-[38vh] overflow-y-auto text-sm">
          {lines.map((l, i) => (
            <li key={i} className="flex items-baseline gap-2 py-1">
              <span className="truncate">{l.label}</span>
              <span className="flex-1 border-b border-dotted border-line translate-y-[-3px]" aria-hidden />
              <span className={`font-bold tabular-nums whitespace-nowrap ${l.tone === "red" ? "text-brand" : l.tone === "green" ? "text-green-700" : ""}`}>{l.value}</span>
            </li>
          ))}
        </ul>
      )}
      {footer && <div className="px-4 py-2 border-t border-dashed border-line text-xs text-muted">{footer}</div>}
    </div>
  );
}

/** Daftar barang dengan kolom jumlah — dipakai di produksi, order, sisa, rusak, opname */
export function ItemQtyList({
  value,
  onChange,
  items,
  info,
  hint,
  placeholder = "0",
  tone,
  below,
}: {
  value: Qty;
  onChange: (q: Qty) => void;
  items?: Item[];
  /** info kecil di bawah nama barang, mis. stok terkini */
  info?: (it: Item) => React.ReactNode;
  hint?: string;
  placeholder?: string;
  /** warnai kotak tertentu: merah = perlu dicek, kuning = ada selisih */
  tone?: (it: Item) => "red" | "yellow" | undefined;
  /** isian tambahan di bawah kolom jumlah (mis. alasan selisih) */
  below?: (it: Item) => React.ReactNode;
}) {
  const app = useApp();
  const list = items || app.items;
  const grid = useRef<HTMLDivElement>(null);
  const filled = list.filter((it) => isFilled(value[it.id])).length;

  // Enter → pindah ke kotak berikutnya (cepat untuk input banyak barang)
  function next(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const inputs = [...(grid.current?.querySelectorAll<HTMLInputElement>("input[data-qty]") || [])];
    const i = inputs.indexOf(e.currentTarget);
    if (i >= 0 && inputs[i + 1]) inputs[i + 1].focus();
    else e.currentTarget.blur();
  }

  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-3">
        {hint ? <p className="text-sm text-ink/80 leading-snug">{hint}</p> : <span />}
        <span className="shrink-0 text-xs font-semibold text-muted tabular-nums">
          {filled}/{list.length} diisi
        </span>
      </div>
      <div ref={grid} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 gap-2">
        {list.map((it) => {
          const has = isFilled(value[it.id]);
          const t = tone?.(it);
          const box =
            t === "red"
              ? "border-brand bg-red-50"
              : t === "yellow"
                ? "border-gold bg-yellow-50"
                : has
                  ? "border-ink/60 bg-cream"
                  : "border-line bg-white";
          return (
            <div key={it.id} className={`relative rounded-2xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-gold ${box}`}>
              {has && <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-brand" aria-hidden />}
              <label htmlFor={`q-${it.id}`} className="block cursor-pointer">
                <span className="block font-bold leading-tight text-[15px] pr-3">{it.name}</span>
                {info && <span className="block text-[11px] leading-snug text-muted mt-1">{info(it)}</span>}
              </label>
              <div className="mt-2 flex items-center rounded-xl border border-line bg-white focus-within:border-ink">
                <input
                  id={`q-${it.id}`}
                  data-qty
                  type="number"
                  inputMode="decimal"
                  enterKeyHint="next"
                  min={0}
                  step="any"
                  className="w-full min-w-0 min-h-11 bg-transparent pl-3 pr-1 text-right text-lg font-bold tabular-nums placeholder:font-normal placeholder:text-muted/50 focus:outline-none"
                  placeholder={placeholder}
                  value={value[it.id] ?? ""}
                  onChange={(e) => onChange({ ...value, [it.id]: e.target.value })}
                  onKeyDown={next}
                  onFocus={(e) => e.currentTarget.select()}
                />
                <span className="pr-3 text-xs text-muted">{it.unit}</span>
              </div>
              {below?.(it)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Baris ringkasan dari isian jumlah (untuk <Summary>) */
export function summaryLines(q: Qty, items: Item[]) {
  return items.filter((it) => isFilled(q[it.id])).map((it) => ({ label: it.name, value: `${fmtNum(Number(String(q[it.id]).replace(",", ".")))} ${it.unit}` }));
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

/** Pilihan berbentuk tombol (mis. jenis rusak/retur/tester) */
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string; hint?: string }[]; label: string }) {
  const cur = options.find((o) => o.id === value);
  return (
    <div>
      <span className="block text-sm font-semibold mb-1">{label}</span>
      <div className="grid gap-1 p-1 rounded-2xl bg-white border border-line" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={o.id === value}
            onClick={() => onChange(o.id)}
            className={`min-h-11 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${o.id === value ? "bg-ink text-white" : "text-ink hover:bg-cream"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {cur?.hint && <Hint>{cur.hint}</Hint>}
    </div>
  );
}

/** Tanggal otomatis. Hanya owner yang bisa mengganti. */
export function BizDate({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { me } = useApp();
  if (me?.role !== "owner")
    return (
      <div className="text-sm rounded-2xl bg-white border border-line px-4 py-3">
        Tanggal: <b>{fmtDate(value || me!.today)}</b>
        <Hint>Terisi otomatis (hari berganti jam 04.00 pagi).</Hint>
      </div>
    );
  return (
    <Field label="Tanggal" hint="Otomatis hari ini. Owner boleh mengganti untuk input yang terlewat.">
      <input type="date" className={inputCls} value={value} max={me.today} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

/**
 * Info stok terkini per barang, selalu menyebut lokasinya.
 * Contoh: "Stok Dapur Utama: 5 Pcs" atau "Putroagung 0 · Dapur 5".
 * Angka ikut berubah otomatis saat ada input baru (realtime).
 */
export function stockInfo(stock: Record<string, number>, locs: { id: string; label: string }[], loaded = true) {
  return function StockInfo(it: Item) {
    if (!loaded) return "Memuat stok…";
    if (locs.length === 1) return <>Stok {locs[0].label}: <b className="text-ink">{fmtNum(stock[`${locs[0].id}:${it.id}`] ?? 0)}</b> {it.unit}</>;
    return (
      <>
        Stok{" "}
        {locs.map((l, i) => (
          <span key={l.id}>
            {i > 0 && " · "}
            {l.label} <b className="text-ink">{fmtNum(stock[`${l.id}:${it.id}`] ?? 0)}</b>
          </span>
        ))}
      </>
    );
  };
}
