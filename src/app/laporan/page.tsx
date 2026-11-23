"use client";

import { useEffect, useMemo, useState } from "react";
import { ExportBar } from "@/components/ExportBar";
import { Page } from "@/components/Shell";
import { StockTable } from "@/components/StockTable";
import { Empty, Field, inputCls, Spinner } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { addDays, fmtDate, fmtNum, fmtTime, weekStart } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { TX_LABEL, type Tx, type TxType } from "@/lib/types";

const TABS = [
  { id: "stok", label: "Stok" },
  { id: "mutasi", label: "Mutasi" },
  { id: "kirim", label: "Pengiriman" },
  { id: "pakai", label: "Pemakaian" },
  { id: "selisih", label: "Selisih & Rusak" },
  { id: "opname", label: "Opname" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function LaporanPage() {
  return (
    <Page title="Laporan" roles={["owner", "supervisor"]} wide>
      <Reports />
    </Page>
  );
}

const tsFrom = (d: string) => `${d}T04:00:00+07:00`;
const tsTo = (d: string) => `${addDays(d, 1)}T04:00:00+07:00`;

function Reports() {
  const { me } = useApp();
  const [tab, setTab] = useState<TabId>("stok");
  const [from, setFrom] = useState(addDays(me!.today, -6));
  const [to, setTo] = useState(me!.today);

  return (
    <>
      <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1 no-print">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap px-3 py-1.5 rounded-full text-sm border ${tab === t.id ? "bg-ink text-white border-ink" : "bg-white border-line"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab !== "stok" && (
        <div className="grid grid-cols-2 gap-2 no-print">
          <Field label="Dari">
            <input type="date" className={inputCls} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="Sampai">
            <input type="date" className={inputCls} value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </Field>
        </div>
      )}
      {tab === "stok" && <StockTable />}
      {tab === "mutasi" && <Mutasi from={from} to={to} />}
      {tab === "kirim" && <Pengiriman from={from} to={to} />}
      {tab === "pakai" && <Pemakaian from={from} to={to} />}
      {tab === "selisih" && <Selisih from={from} to={to} />}
      {tab === "opname" && <Opname from={from} to={to} />}
    </>
  );
}

function Title({ children, from, to }: { children: React.ReactNode; from: string; to: string }) {
  return (
    <div className="px-3 py-2">
      <div className="font-bold">{children}</div>
      <div className="text-xs text-muted">
        {fmtDate(from)} – {fmtDate(to)} · Bakso Gepeng Mas Her
      </div>
    </div>
  );
}

/* ---------------- Mutasi ---------------- */
function Mutasi({ from, to }: { from: string; to: string }) {
  const { locations, items, item, locName, version } = useApp();
  const [loc, setLoc] = useState("");
  const [itemId, setItemId] = useState("");
  const [type, setType] = useState("");
  const [who, setWho] = useState("");
  const [rows, setRows] = useState<Tx[] | null>(null);

  useEffect(() => {
    setRows(null);
    let q = supabase.from("transactions").select("*").gte("biz_date", from).lte("biz_date", to).order("at", { ascending: false }).limit(2000);
    if (loc) q = q.eq("location_id", loc);
    if (itemId) q = q.eq("item_id", Number(itemId));
    if (type) q = q.eq("type", type);
    q.then(({ data }) => setRows((data as Tx[]) || []));
  }, [from, to, loc, itemId, type, version]);

  const people = useMemo(() => [...new Set((rows || []).map((r) => r.created_by_name || ""))].filter(Boolean).sort(), [rows]);
  const shown = (rows || []).filter((r) => !who || r.created_by_name === who);
  const totals = shown.reduce<Record<string, number>>((a, r) => ((a[r.type] = (a[r.type] || 0) + Number(r.qty)), a), {});

  return (
    <>
      <div className="grid grid-cols-2 gap-2 no-print">
        <select className={inputCls} value={loc} onChange={(e) => setLoc(e.target.value)}>
          <option value="">Semua lokasi</option>
          {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <select className={inputCls} value={itemId} onChange={(e) => setItemId(e.target.value)}>
          <option value="">Semua item</option>
          {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
        <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Semua jenis</option>
          {Object.entries(TX_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className={inputCls} value={who} onChange={(e) => setWho(e.target.value)}>
          <option value="">Semua staf</option>
          {people.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <ExportBar targetId="rep" filename="mutasi-stok" />
      <div id="rep" className="print-area rounded-2xl bg-white border border-line overflow-x-auto">
        <Title from={from} to={to}>
          Mutasi Stok {loc && `· ${locName(loc)}`} {itemId && `· ${item(Number(itemId))?.name}`}
        </Title>
        {itemId && Object.keys(totals).length > 0 && (
          <div className="px-3 pb-2 text-xs flex flex-wrap gap-x-3">
            {Object.entries(totals).map(([k, v]) => (
              <span key={k}>
                {TX_LABEL[k as TxType]}: <b>{fmtNum(v)}</b>
              </span>
            ))}
          </div>
        )}
        {!rows ? <Spinner /> : shown.length === 0 ? <Empty>Tidak ada data.</Empty> : (
          <table className="report">
            <thead>
              <tr><th>Waktu</th><th>Lokasi</th><th>Item</th><th>Jenis</th><th className="num">Qty</th><th>Oleh / Ket.</th></tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{fmtTime(r.at)}</td>
                  <td>{locName(r.location_id)}</td>
                  <td>{item(r.item_id)?.name}</td>
                  <td>{TX_LABEL[r.type]}{r.order_id ? ` #${r.order_id}` : ""}</td>
                  <td className={`num font-semibold ${Number(r.qty) < 0 ? "text-brand" : "text-green-700"}`}>{Number(r.qty) > 0 ? "+" : ""}{fmtNum(Number(r.qty))}</td>
                  <td>{r.created_by_name}{r.note ? <div className="text-xs text-muted">{r.note}</div> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {rows && rows.length >= 2000 && <p className="text-xs text-muted px-3 py-2">Menampilkan 2.000 baris terbaru. Persempit tanggal untuk melihat semua.</p>}
      </div>
    </>
  );
}

/* ---------------- Pengiriman ---------------- */
type ShipLine = { item_id: number; qty_sent: number | null; qty_recv: number | null; orders: { id: number; outlet_id: string; shipped_at: string; biz_date: string } };

function periodKey(ts: string, p: "hari" | "minggu" | "bulan") {
  const d = new Date(new Date(ts).getTime() - 4 * 3600_000).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  if (p === "hari") return d;
  if (p === "minggu") return weekStart(d);
  return d.slice(0, 7);
}
function periodLabel(k: string, p: "hari" | "minggu" | "bulan") {
  if (p === "hari") return fmtDate(k);
  if (p === "minggu") return `Minggu ${fmtDate(k)}`;
  const [y, m] = k.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
}

function Pengiriman({ from, to }: { from: string; to: string }) {
  const { locations, items, version } = useApp();
  const [p, setP] = useState<"hari" | "minggu" | "bulan">("hari");
  const [rows, setRows] = useState<ShipLine[] | null>(null);
  const outlets = locations.filter((l) => l.kind === "outlet");

  useEffect(() => {
    setRows(null);
    supabase
      .from("order_lines")
      .select("item_id,qty_sent,qty_recv,orders!inner(id,outlet_id,shipped_at,biz_date)")
      .gte("orders.shipped_at", tsFrom(from))
      .lt("orders.shipped_at", tsTo(to))
      .then(({ data }) => setRows((data as unknown as ShipLine[]) || []));
  }, [from, to, version]);

  const groups = useMemo(() => {
    const g: Record<string, Record<string, Record<number, number>>> = {};
    (rows || []).forEach((r) => {
      const k = periodKey(r.orders.shipped_at, p);
      g[k] ??= {};
      g[k][r.orders.outlet_id] ??= {};
      g[k][r.orders.outlet_id][r.item_id] = (g[k][r.orders.outlet_id][r.item_id] || 0) + Number(r.qty_sent || 0);
    });
    return Object.entries(g).sort(([a], [b]) => b.localeCompare(a));
  }, [rows, p]);

  return (
    <>
      <div className="grid grid-cols-3 gap-2 no-print">
        {(["hari", "minggu", "bulan"] as const).map((x) => (
          <button key={x} onClick={() => setP(x)} className={`min-h-10 rounded-xl border text-sm font-semibold ${p === x ? "bg-ink text-white" : "bg-white border-line"}`}>
            Per {x}
          </button>
        ))}
      </div>
      <ExportBar targetId="rep" filename="rekap-pengiriman" />
      <div id="rep" className="print-area rounded-2xl bg-white border border-line overflow-x-auto">
        <Title from={from} to={to}>Rekap Pengiriman Dapur → Outlet (per {p})</Title>
        {!rows ? <Spinner /> : groups.length === 0 ? <Empty>Belum ada pengiriman.</Empty> : (
          <table className="report">
            <thead>
              <tr><th>Item</th>{outlets.map((o) => <th key={o.id} className="num">{o.name}</th>)}<th className="num">Total</th></tr>
            </thead>
            <tbody>
              {groups.map(([k, byOutlet]) => (
                <Group key={k} label={periodLabel(k, p)} cols={outlets.length + 2}>
                  {items
                    .filter((it) => outlets.some((o) => byOutlet[o.id]?.[it.id]))
                    .map((it) => {
                      const vals = outlets.map((o) => byOutlet[o.id]?.[it.id] || 0);
                      return (
                        <tr key={it.id}>
                          <td>{it.name} <span className="text-xs text-muted">{it.unit}</span></td>
                          {vals.map((v, i) => <td key={i} className="num">{v ? fmtNum(v) : "–"}</td>)}
                          <td className="num font-bold">{fmtNum(vals.reduce((a, b) => a + b, 0))}</td>
                        </tr>
                      );
                    })}
                </Group>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

function Group({ label, cols, children }: { label: string; cols: number; children: React.ReactNode }) {
  return (
    <>
      <tr>
        <td colSpan={cols} className="bg-cream font-bold">{label}</td>
      </tr>
      {children}
    </>
  );
}

/* ---------------- Pemakaian ---------------- */
function Pemakaian({ from, to }: { from: string; to: string }) {
  const { locations, items, version } = useApp();
  const [rows, setRows] = useState<{ location_id: string; biz_date: string; item_id: number; sisa: number; pemakaian: number; created_by_name: string }[] | null>(null);
  const outlets = locations.filter((l) => l.kind === "outlet");

  useEffect(() => {
    setRows(null);
    supabase
      .from("daily_counts")
      .select("*")
      .gte("biz_date", from)
      .lte("biz_date", to)
      .then(({ data }) => setRows(data || []));
  }, [from, to, version]);

  const sum = (loc: string, item: number) => (rows || []).filter((r) => r.location_id === loc && r.item_id === item).reduce((a, r) => a + Number(r.pemakaian), 0);
  const days = new Set((rows || []).map((r) => `${r.location_id}:${r.biz_date}`));

  return (
    <>
      <ExportBar targetId="rep" filename="pemakaian" />
      <div id="rep" className="print-area rounded-2xl bg-white border border-line overflow-x-auto">
        <Title from={from} to={to}>Pemakaian Bahan per Outlet (dari laporan sisa harian)</Title>
        <div className="px-3 pb-2 text-xs text-muted">
          Hari terlapor: {outlets.map((o) => `${o.name} ${[...days].filter((d) => d.startsWith(o.id + ":")).length} hari`).join(" · ")}
        </div>
        {!rows ? <Spinner /> : rows.length === 0 ? <Empty>Belum ada laporan sisa.</Empty> : (
          <table className="report">
            <thead>
              <tr><th>Item</th>{outlets.map((o) => <th key={o.id} className="num">{o.name}</th>)}<th className="num">Total</th></tr>
            </thead>
            <tbody>
              {items.map((it) => {
                const vals = outlets.map((o) => sum(o.id, it.id));
                return (
                  <tr key={it.id}>
                    <td>{it.name} <span className="text-xs text-muted">{it.unit}</span></td>
                    {vals.map((v, i) => <td key={i} className={`num ${v < 0 ? "text-brand" : ""}`}>{fmtNum(v)}</td>)}
                    <td className="num font-bold">{fmtNum(vals.reduce((a, b) => a + b, 0))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <p className="px-3 py-2 text-xs text-muted">Angka minus (merah) = sisa fisik lebih banyak dari stok sistem. Perlu dicek.</p>
      </div>
    </>
  );
}

/* ---------------- Selisih & Rusak ---------------- */
function Selisih({ from, to }: { from: string; to: string }) {
  const { item, locName, version } = useApp();
  const [diffs, setDiffs] = useState<(ShipLine & { orders: ShipLine["orders"] & { received_by_name: string; receive_note: string | null } })[] | null>(null);
  const [waste, setWaste] = useState<Tx[] | null>(null);

  useEffect(() => {
    setDiffs(null);
    setWaste(null);
    supabase
      .from("order_lines")
      .select("item_id,qty_sent,qty_recv,orders!inner(id,outlet_id,shipped_at,biz_date,received_by_name,receive_note,status)")
      .eq("orders.status", "diterima")
      .gte("orders.shipped_at", tsFrom(from))
      .lt("orders.shipped_at", tsTo(to))
      .then(({ data }) =>
        setDiffs(((data as unknown as typeof diffs) || []).filter((r) => Number(r.qty_sent) !== Number(r.qty_recv))),
      );
    supabase
      .from("transactions")
      .select("*")
      .in("type", ["rusak", "retur", "tester"])
      .gte("biz_date", from)
      .lte("biz_date", to)
      .order("at", { ascending: false })
      .then(({ data }) => setWaste((data as Tx[]) || []));
  }, [from, to, version]);

  return (
    <>
      <ExportBar targetId="rep" filename="selisih-rusak" />
      <div id="rep" className="print-area rounded-2xl bg-white border border-line overflow-x-auto">
        <Title from={from} to={to}>Selisih Kiriman (dikirim ≠ diterima)</Title>
        {!diffs ? <Spinner /> : diffs.length === 0 ? <Empty>Tidak ada selisih. 👍</Empty> : (
          <table className="report">
            <thead><tr><th>Order</th><th>Item</th><th className="num">Kirim</th><th className="num">Terima</th><th className="num">Selisih</th></tr></thead>
            <tbody>
              {diffs.map((r, i) => (
                <tr key={i} className="text-red-800">
                  <td>#{r.orders.id} {locName(r.orders.outlet_id)}<div className="text-xs text-muted">{fmtTime(r.orders.shipped_at)} · {r.orders.received_by_name}{r.orders.receive_note ? ` · ${r.orders.receive_note}` : ""}</div></td>
                  <td>{item(r.item_id)?.name}</td>
                  <td className="num">{fmtNum(Number(r.qty_sent))}</td>
                  <td className="num">{fmtNum(Number(r.qty_recv))}</td>
                  <td className="num font-bold">{fmtNum(Number(r.qty_recv) - Number(r.qty_sent))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="px-3 pt-4 pb-2 font-bold">Rusak / Retur / Tester</div>
        {!waste ? <Spinner /> : waste.length === 0 ? <Empty>Tidak ada.</Empty> : (
          <table className="report">
            <thead><tr><th>Waktu</th><th>Lokasi</th><th>Item</th><th>Jenis</th><th className="num">Qty</th><th>Oleh / Ket.</th></tr></thead>
            <tbody>
              {waste.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{fmtTime(r.at)}</td>
                  <td>{locName(r.location_id)}</td>
                  <td>{item(r.item_id)?.name}</td>
                  <td>{TX_LABEL[r.type]}</td>
                  <td className="num">{fmtNum(-Number(r.qty))}</td>
                  <td>{r.created_by_name}<div className="text-xs text-muted">{r.note}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

/* ---------------- Opname ---------------- */
type OpnameRow = {
  id: number; location_id: string; biz_date: string; note: string | null; created_by_name: string; created_at: string;
  opname_lines: { item_id: number; system_qty: number; actual_qty: number; reason: string | null }[];
};

function Opname({ from, to }: { from: string; to: string }) {
  const { item, locName, version } = useApp();
  const [rows, setRows] = useState<OpnameRow[] | null>(null);

  useEffect(() => {
    setRows(null);
    supabase
      .from("opnames")
      .select("*, opname_lines(*)")
      .gte("biz_date", from)
      .lte("biz_date", to)
      .order("created_at", { ascending: false })
      .then(({ data }) => setRows((data as OpnameRow[]) || []));
  }, [from, to, version]);

  return (
    <>
      <ExportBar targetId="rep" filename="riwayat-opname" />
      <div id="rep" className="print-area rounded-2xl bg-white border border-line overflow-x-auto">
        <Title from={from} to={to}>Riwayat Stok Opname</Title>
        {!rows ? <Spinner /> : rows.length === 0 ? <Empty>Belum ada opname.</Empty> : rows.map((o) => (
          <div key={o.id} className="border-t border-line">
            <div className="px-3 py-2 bg-cream text-sm">
              <b>{locName(o.location_id)}</b> · {fmtTime(o.created_at)} · oleh <b>{o.created_by_name}</b>
              {o.note && <div className="text-xs text-muted">{o.note}</div>}
            </div>
            <table className="report">
              <thead><tr><th>Item</th><th className="num">Sistem</th><th className="num">Fisik</th><th className="num">Koreksi</th><th>Alasan</th></tr></thead>
              <tbody>
                {o.opname_lines.map((l) => {
                  const d = Number(l.actual_qty) - Number(l.system_qty);
                  return (
                    <tr key={l.item_id} className={d !== 0 ? "font-semibold" : "text-muted"}>
                      <td>{item(l.item_id)?.name}</td>
                      <td className="num">{fmtNum(Number(l.system_qty))}</td>
                      <td className="num">{fmtNum(Number(l.actual_qty))}</td>
                      <td className={`num ${d < 0 ? "text-brand" : d > 0 ? "text-green-700" : ""}`}>{d === 0 ? "–" : (d > 0 ? "+" : "") + fmtNum(d)}</td>
                      <td className="text-xs">{l.reason}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </>
  );
}
