"use client";

import { useEffect, useMemo, useState } from "react";
import { ExportBar } from "@/components/ExportBar";
import { ReportDoc } from "@/components/ReportDoc";
import { Page } from "@/components/Shell";
import { StockTable } from "@/components/StockTable";
import { Field, Hint, inputCls, Spinner } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { addDays, fmtDateDoc, fmtNum, fmtStampDoc, weekStart } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { TX_LABEL, type Tx, type TxType } from "@/lib/types";

const TABS = [
  { id: "stok", label: "Posisi Stok" },
  { id: "mutasi", label: "Mutasi / Kartu Stok" },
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
const periode = (from: string, to: string) => `${fmtDateDoc(from)} s/d ${fmtDateDoc(to)}`;
const LIMIT = 1000; // batas baris per permintaan di Supabase

/** Ambil semua baris (Supabase membatasi 1.000 baris per permintaan). */
async function fetchAll<T>(page: (a: number, b: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const out: T[] = [];
  for (let i = 0; i < 100_000; i += LIMIT) {
    const { data, error } = await page(i, i + LIMIT - 1);
    if (error) throw error;
    out.push(...(data || []));
    if (!data || data.length < LIMIT) break;
  }
  return out;
}

function Reports() {
  const { me } = useApp();
  const [tab, setTab] = useState<TabId>("stok");
  const [from, setFrom] = useState(addDays(me!.today, -6));
  const [to, setTo] = useState(me!.today);

  return (
    <>
      <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1 no-print" role="tablist" aria-label="Jenis laporan">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap min-h-11 px-4 rounded-full text-sm font-semibold border cursor-pointer transition-colors ${
              tab === t.id ? "bg-ink text-white border-ink" : "bg-white border-line hover:bg-cream"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab !== "stok" && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 no-print">
          <Field label="Dari tanggal">
            <input type="date" className={inputCls} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="Sampai tanggal">
            <input type="date" className={inputCls} value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </Field>
        </div>
      )}
      {tab === "stok" && <StockTable formal />}
      {tab === "mutasi" && <Mutasi from={from} to={to} />}
      {tab === "kirim" && <Pengiriman from={from} to={to} />}
      {tab === "pakai" && <Pemakaian from={from} to={to} />}
      {tab === "selisih" && <Selisih from={from} to={to} />}
      {tab === "opname" && <Opname from={from} to={to} />}
    </>
  );
}

/** Baris "memuat / kosong" di dalam tabel dokumen */
function StateRow({ cols, loading, children }: { cols: number; loading?: boolean; children?: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={cols} className="empty">
        {loading ? <Spinner /> : children}
      </td>
    </tr>
  );
}

const ket = (r: Tx) => `${TX_LABEL[r.type]}${r.order_id ? ` · Order #${r.order_id}` : ""}${r.note ? ` – ${r.note}` : ""}`;
const masuk = (q: number) => (q > 0 ? fmtNum(q) : "-");
const keluar = (q: number) => (q < 0 ? fmtNum(-q) : "-");

/* ---------------- Mutasi / Kartu Stok ---------------- */
function Mutasi({ from, to }: { from: string; to: string }) {
  const { locations, items, item, locName, version } = useApp();
  const [loc, setLoc] = useState("");
  const [itemId, setItemId] = useState("");
  const [type, setType] = useState("");
  const [who, setWho] = useState("");
  const [rows, setRows] = useState<Tx[] | null>(null);
  const kartu = !!loc && !!itemId;

  useEffect(() => {
    if (kartu) return;
    setRows(null);
    let q = supabase.from("transactions").select("*").gte("biz_date", from).lte("biz_date", to).order("at", { ascending: true }).limit(LIMIT);
    if (loc) q = q.eq("location_id", loc);
    if (itemId) q = q.eq("item_id", Number(itemId));
    if (type) q = q.eq("type", type);
    q.then(({ data }) => setRows((data as Tx[]) || []));
  }, [from, to, loc, itemId, type, version, kartu]);

  const people = useMemo(() => [...new Set((rows || []).map((r) => r.created_by_name || ""))].filter(Boolean).sort(), [rows]);
  const shown = (rows || []).filter((r) => !who || r.created_by_name === who);
  const it = itemId ? item(Number(itemId)) : undefined;

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 no-print">
        <select className={inputCls} value={loc} onChange={(e) => setLoc(e.target.value)} aria-label="Lokasi">
          <option value="">Semua lokasi</option>
          {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <select className={inputCls} value={itemId} onChange={(e) => setItemId(e.target.value)} aria-label="Barang">
          <option value="">Semua barang</option>
          {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
        {!kartu && (
          <>
            <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)} aria-label="Jenis">
              <option value="">Semua jenis</option>
              {Object.entries(TX_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select className={inputCls} value={who} onChange={(e) => setWho(e.target.value)} aria-label="Staf">
              <option value="">Semua staf</option>
              {people.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </>
        )}
      </div>
      <div className="no-print -mt-2">
        <Hint>
          {kartu
            ? "Mode Kartu Stok: saldo awal, barang masuk/keluar, dan saldo berjalan untuk 1 barang di 1 lokasi."
            : "Tips: pilih 1 lokasi + 1 barang untuk melihat Kartu Stok lengkap dengan saldo."}
        </Hint>
      </div>

      {kartu ? (
        <KartuStok from={from} to={to} loc={loc} itemId={Number(itemId)} />
      ) : (
        <>
          <ExportBar targetId="rep" filename="mutasi-stok" />
          <ReportDoc
            id="rep"
            title="Laporan Mutasi Stok"
            minWidth={720}
            meta={[
              ["Periode", periode(from, to)],
              ["Lokasi", loc ? locName(loc) : "Semua lokasi"],
              ["Barang", it ? it.name : "Semua barang"],
              ["Jenis", type ? TX_LABEL[type as TxType] : "Semua jenis"],
              ...(who ? ([["Staf", who]] as [string, string][]) : []),
            ]}
            notes={rows && rows.length >= LIMIT ? <>Menampilkan {fmtNum(LIMIT)} baris pertama. Persempit tanggal untuk melihat semua.</> : undefined}
          >
            <table className="doc-table">
              <thead>
                <tr>
                  <th>No</th><th>Tanggal / Jam</th><th>Lokasi</th><th>Nama Barang</th><th>Keterangan</th><th>Masuk</th><th>Keluar</th><th>Satuan</th><th>Oleh</th>
                </tr>
              </thead>
              <tbody>
                {!rows ? <StateRow cols={9} loading /> : shown.length === 0 ? <StateRow cols={9}>Tidak ada data pada periode ini.</StateRow> : shown.map((r, i) => {
                  const q = Number(r.qty);
                  return (
                    <tr key={r.id}>
                      <td className="no">{i + 1}</td>
                      <td className="c">{fmtStampDoc(r.at)}</td>
                      <td>{locName(r.location_id)}</td>
                      <td>{item(r.item_id)?.name}</td>
                      <td>{ket(r)}</td>
                      <td className="num">{masuk(q)}</td>
                      <td className="num">{keluar(q)}</td>
                      <td className="c">{item(r.item_id)?.unit}</td>
                      <td>{r.created_by_name}</td>
                    </tr>
                  );
                })}
                {it && shown.length > 0 && (
                  <tr className="total">
                    <td colSpan={5} className="c">JUMLAH</td>
                    <td className="num">{fmtNum(shown.reduce((a, r) => a + Math.max(0, Number(r.qty)), 0))}</td>
                    <td className="num">{fmtNum(shown.reduce((a, r) => a + Math.max(0, -Number(r.qty)), 0))}</td>
                    <td className="c">{it.unit}</td>
                    <td />
                  </tr>
                )}
              </tbody>
            </table>
          </ReportDoc>
        </>
      )}
    </>
  );
}

function KartuStok({ from, to, loc, itemId }: { from: string; to: string; loc: string; itemId: number }) {
  const { item, locName, version } = useApp();
  const [data, setData] = useState<{ opening: number; rows: Tx[] } | null>(null);
  const [err, setErr] = useState("");
  const it = item(itemId);

  useEffect(() => {
    setData(null);
    setErr("");
    (async () => {
      try {
        // saldo awal = stok sekarang − semua mutasi sejak tanggal "dari"
        const { data: st, error } = await supabase.from("v_stock").select("qty").eq("location_id", loc).eq("item_id", itemId).maybeSingle();
        if (error) throw error;
        const since = await fetchAll<Tx>((a, b) =>
          supabase.from("transactions").select("*").eq("location_id", loc).eq("item_id", itemId).gte("biz_date", from).order("at", { ascending: true }).order("id", { ascending: true }).range(a, b),
        );
        const opening = Number(st?.qty || 0) - since.reduce((s, r) => s + Number(r.qty), 0);
        setData({ opening, rows: since.filter((r) => r.biz_date <= to) });
      } catch {
        setErr("Gagal memuat data. Periksa internet lalu coba lagi.");
        setData({ opening: 0, rows: [] });
      }
    })();
  }, [from, to, loc, itemId, version]);

  // saldo berjalan per baris
  const running = (data?.rows || []).reduce<number[]>((acc, r) => [...acc, (acc.at(-1) ?? data!.opening) + Number(r.qty)], []);
  const saldo = running.at(-1) ?? data?.opening ?? 0;
  const totIn = (data?.rows || []).reduce((a, r) => a + Math.max(0, Number(r.qty)), 0);
  const totOut = (data?.rows || []).reduce((a, r) => a + Math.max(0, -Number(r.qty)), 0);

  return (
    <>
      <ExportBar targetId="rep" filename={`kartu-stok-${it?.name.toLowerCase().replace(/\s+/g, "-")}`} />
      <ReportDoc
        id="rep"
        title="Kartu Stok Barang"
        minWidth={640}
        meta={[
          ["Nama barang", it?.name],
          ["Lokasi", locName(loc)],
          ["Satuan", it?.unit],
          ["Periode", periode(from, to)],
        ]}
        notes={err || undefined}
      >
        <table className="doc-table">
          <thead>
            <tr>
              <th>No</th><th>Tanggal</th><th>Keterangan</th><th>Masuk</th><th>Keluar</th><th>Satuan</th><th>Saldo Stok</th><th>Oleh</th>
            </tr>
          </thead>
          <tbody>
            {!data ? (
              <StateRow cols={8} loading />
            ) : (
              <>
                <tr>
                  <td className="no">1</td>
                  <td className="c">{fmtDateDoc(from)}</td>
                  <td>Saldo awal</td>
                  <td className="num">-</td>
                  <td className="num">-</td>
                  <td className="c">{it?.unit}</td>
                  <td className="num"><b>{fmtNum(data.opening)}</b></td>
                  <td />
                </tr>
                {data.rows.map((r, i) => {
                  const q = Number(r.qty);
                  const bal = running[i];
                  return (
                    <tr key={r.id}>
                      <td className="no">{i + 2}</td>
                      <td className="c">{fmtStampDoc(r.at)}</td>
                      <td>{ket(r)}</td>
                      <td className="num">{masuk(q)}</td>
                      <td className="num">{keluar(q)}</td>
                      <td className="c">{it?.unit}</td>
                      <td className="num"><span className={bal < 0 ? "flag" : undefined}>{fmtNum(bal)}</span></td>
                      <td>{r.created_by_name}</td>
                    </tr>
                  );
                })}
                {data.rows.length === 0 && <StateRow cols={8}>Tidak ada mutasi pada periode ini.</StateRow>}
                <tr className="total">
                  <td colSpan={3} className="c">JUMLAH / SALDO AKHIR</td>
                  <td className="num">{fmtNum(totIn)}</td>
                  <td className="num">{fmtNum(totOut)}</td>
                  <td className="c">{it?.unit}</td>
                  <td className="num">{fmtNum(saldo)}</td>
                  <td />
                </tr>
              </>
            )}
          </tbody>
        </table>
      </ReportDoc>
    </>
  );
}

/* ---------------- Pengiriman ---------------- */
type ShipLine = { item_id: number; qty_sent: number | null; qty_recv: number | null; orders: { id: number; outlet_id: string; shipped_at: string; biz_date: string } };
type Period = "hari" | "minggu" | "bulan";

function periodKey(ts: string, p: Period) {
  const d = new Date(new Date(ts).getTime() - 4 * 3600_000).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  if (p === "hari") return d;
  if (p === "minggu") return weekStart(d);
  return d.slice(0, 7);
}
function periodLabel(k: string, p: Period) {
  if (p === "hari") return `Tanggal ${fmtDateDoc(k)}`;
  if (p === "minggu") return `Minggu mulai ${fmtDateDoc(k)}`;
  const [y, m] = k.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
}

function Pengiriman({ from, to }: { from: string; to: string }) {
  const { locations, items, version } = useApp();
  const [p, setP] = useState<Period>("hari");
  const [rows, setRows] = useState<ShipLine[] | null>(null);
  const outlets = locations.filter((l) => l.kind === "outlet");
  const cols = outlets.length + 4;

  useEffect(() => {
    setRows(null);
    fetchAll<ShipLine>((a, b) =>
      supabase
        .from("order_lines")
        .select("item_id,qty_sent,qty_recv,orders!inner(id,outlet_id,shipped_at,biz_date)")
        .gte("orders.shipped_at", tsFrom(from))
        .lt("orders.shipped_at", tsTo(to))
        .range(a, b) as unknown as PromiseLike<{ data: ShipLine[] | null; error: unknown }>,
    )
      .then(setRows)
      .catch(() => setRows([]));
  }, [from, to, version]);

  const groups = useMemo(() => {
    const g: Record<string, Record<string, Record<number, number>>> = {};
    (rows || []).forEach((r) => {
      const k = periodKey(r.orders.shipped_at, p);
      g[k] ??= {};
      g[k][r.orders.outlet_id] ??= {};
      g[k][r.orders.outlet_id][r.item_id] = (g[k][r.orders.outlet_id][r.item_id] || 0) + Number(r.qty_sent || 0);
    });
    return Object.entries(g).sort(([a], [b]) => a.localeCompare(b));
  }, [rows, p]);

  const orderCount = new Set((rows || []).map((r) => r.orders.id)).size;

  return (
    <>
      <div className="flex gap-2 no-print" role="group" aria-label="Kelompokkan per">
        {(["hari", "minggu", "bulan"] as const).map((x) => (
          <button
            key={x}
            onClick={() => setP(x)}
            aria-pressed={p === x}
            className={`min-h-11 px-4 rounded-full border text-sm font-semibold cursor-pointer transition-colors ${p === x ? "bg-ink text-white border-ink" : "bg-white border-line hover:bg-cream"}`}
          >
            Per {x}
          </button>
        ))}
      </div>
      <ExportBar targetId="rep" filename="rekap-pengiriman" />
      <ReportDoc
        id="rep"
        title="Rekap Pengiriman Barang"
        minWidth={600}
        meta={[
          ["Periode", periode(from, to)],
          ["Dari", "Dapur Utama"],
          ["Dikelompokkan", `Per ${p}`],
          ["Jumlah order", `${orderCount} order`],
        ]}
        notes="Jumlah = barang yang dikirim dapur (sesuai input saat kirim)."
      >
        <table className="doc-table">
          <thead>
            <tr>
              <th>No</th><th>Nama Barang</th><th>Satuan</th>
              {outlets.map((o) => <th key={o.id}>{o.name}</th>)}
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {!rows ? <StateRow cols={cols} loading /> : groups.length === 0 ? <StateRow cols={cols}>Belum ada pengiriman pada periode ini.</StateRow> : groups.map(([k, byOutlet]) => {
              const list = items.filter((it) => outlets.some((o) => byOutlet[o.id]?.[it.id]));
              return (
                <Group key={k} label={periodLabel(k, p)} cols={cols}>
                  {list.map((it, i) => {
                    const vals = outlets.map((o) => byOutlet[o.id]?.[it.id] || 0);
                    return (
                      <tr key={it.id}>
                        <td className="no">{i + 1}</td>
                        <td>{it.name}</td>
                        <td className="c">{it.unit}</td>
                        {vals.map((v, j) => <td key={j} className="num">{v ? fmtNum(v) : "-"}</td>)}
                        <td className="num"><b>{fmtNum(vals.reduce((a, b) => a + b, 0))}</b></td>
                      </tr>
                    );
                  })}
                </Group>
              );
            })}
          </tbody>
        </table>
      </ReportDoc>
    </>
  );
}

function Group({ label, cols, children }: { label: string; cols: number; children: React.ReactNode }) {
  return (
    <>
      <tr className="group">
        <td colSpan={cols}>{label}</td>
      </tr>
      {children}
    </>
  );
}

/* ---------------- Pemakaian ---------------- */
type CountRow = { location_id: string; biz_date: string; item_id: number; sisa: number; pemakaian: number; created_by_name: string };

function Pemakaian({ from, to }: { from: string; to: string }) {
  const { locations, items, version } = useApp();
  const [rows, setRows] = useState<CountRow[] | null>(null);
  const outlets = locations.filter((l) => l.kind === "outlet");
  const cols = outlets.length + 4;

  useEffect(() => {
    setRows(null);
    fetchAll<CountRow>((a, b) => supabase.from("daily_counts").select("*").gte("biz_date", from).lte("biz_date", to).range(a, b))
      .then(setRows)
      .catch(() => setRows([]));
  }, [from, to, version]);

  const sum = (loc: string, item: number) => (rows || []).filter((r) => r.location_id === loc && r.item_id === item).reduce((a, r) => a + Number(r.pemakaian), 0);
  const days = new Set((rows || []).map((r) => `${r.location_id}:${r.biz_date}`));

  return (
    <>
      <ExportBar targetId="rep" filename="pemakaian" />
      <ReportDoc
        id="rep"
        title="Laporan Pemakaian Barang"
        minWidth={560}
        meta={[
          ["Periode", periode(from, to)],
          ["Sumber", "Laporan sisa harian outlet"],
          ...outlets.map((o) => [`Hari lapor ${o.name}`, `${[...days].filter((d) => d.startsWith(o.id + ":")).length} hari`] as [string, string]),
        ]}
        notes={<>Pemakaian = stok sistem − sisa fisik saat tutup. Angka bertanda <b className="flag">*</b> minus: sisa fisik lebih banyak dari stok sistem, perlu dicek.</>}
      >
        <table className="doc-table">
          <thead>
            <tr>
              <th>No</th><th>Nama Barang</th><th>Satuan</th>
              {outlets.map((o) => <th key={o.id}>{o.name}</th>)}
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {!rows ? <StateRow cols={cols} loading /> : rows.length === 0 ? <StateRow cols={cols}>Belum ada laporan sisa pada periode ini.</StateRow> : items.map((it, i) => {
              const vals = outlets.map((o) => sum(o.id, it.id));
              const tot = vals.reduce((a, b) => a + b, 0);
              return (
                <tr key={it.id}>
                  <td className="no">{i + 1}</td>
                  <td>{it.name}</td>
                  <td className="c">{it.unit}</td>
                  {vals.map((v, j) => <td key={j} className="num"><span className={v < 0 ? "flag" : undefined}>{fmtNum(v)}{v < 0 && "*"}</span></td>)}
                  <td className="num"><b>{fmtNum(tot)}</b></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ReportDoc>
    </>
  );
}

/* ---------------- Selisih & Rusak ---------------- */
type DiffLine = ShipLine & { orders: ShipLine["orders"] & { received_by_name: string; receive_note: string | null } };

function Selisih({ from, to }: { from: string; to: string }) {
  const { item, locName, version } = useApp();
  const [diffs, setDiffs] = useState<DiffLine[] | null>(null);
  const [waste, setWaste] = useState<Tx[] | null>(null);

  useEffect(() => {
    setDiffs(null);
    setWaste(null);
    fetchAll<DiffLine>((a, b) =>
      supabase
        .from("order_lines")
        .select("item_id,qty_sent,qty_recv,orders!inner(id,outlet_id,shipped_at,biz_date,received_by_name,receive_note,status)")
        .eq("orders.status", "diterima")
        .gte("orders.shipped_at", tsFrom(from))
        .lt("orders.shipped_at", tsTo(to))
        .range(a, b) as unknown as PromiseLike<{ data: DiffLine[] | null; error: unknown }>,
    )
      .then((d) => setDiffs(d.filter((r) => Number(r.qty_sent) !== Number(r.qty_recv))))
      .catch(() => setDiffs([]));
    fetchAll<Tx>((a, b) =>
      supabase.from("transactions").select("*").in("type", ["rusak", "retur", "tester"]).gte("biz_date", from).lte("biz_date", to).order("at", { ascending: true }).range(a, b),
    )
      .then(setWaste)
      .catch(() => setWaste([]));
  }, [from, to, version]);

  return (
    <>
      <ExportBar targetId="rep" filename="selisih-rusak" />
      <ReportDoc
        id="rep"
        title="Laporan Selisih & Barang Rusak"
        minWidth={760}
        meta={[
          ["Periode", periode(from, to)],
          ["Lokasi", "Semua lokasi"],
          ["Selisih kiriman", diffs ? `${diffs.length} baris` : "…"],
          ["Rusak/retur/tester", waste ? `${waste.length} catatan` : "…"],
        ]}
        notes="Selisih = jumlah diterima outlet − jumlah dikirim dapur. Minus berarti barang kurang saat diterima."
      >
        <div>
          <div className="doc-section">A. Selisih kiriman (dikirim ≠ diterima)</div>
          <table className="doc-table">
            <thead>
              <tr><th>No</th><th>Tanggal Kirim</th><th>Order</th><th>Outlet</th><th>Nama Barang</th><th>Dikirim</th><th>Diterima</th><th>Selisih</th><th>Satuan</th><th>Penerima / Ket.</th></tr>
            </thead>
            <tbody>
              {!diffs ? <StateRow cols={10} loading /> : diffs.length === 0 ? <StateRow cols={10}>Tidak ada selisih.</StateRow> : diffs.map((r, i) => {
                const d = Number(r.qty_recv) - Number(r.qty_sent);
                return (
                  <tr key={i}>
                    <td className="no">{i + 1}</td>
                    <td className="c">{fmtStampDoc(r.orders.shipped_at)}</td>
                    <td className="c">#{r.orders.id}</td>
                    <td>{locName(r.orders.outlet_id)}</td>
                    <td>{item(r.item_id)?.name}</td>
                    <td className="num">{fmtNum(Number(r.qty_sent))}</td>
                    <td className="num">{fmtNum(Number(r.qty_recv))}</td>
                    <td className="num"><span className="flag">{d > 0 ? "+" : ""}{fmtNum(d)}</span></td>
                    <td className="c">{item(r.item_id)?.unit}</td>
                    <td>{r.orders.received_by_name}{r.orders.receive_note ? ` – ${r.orders.receive_note}` : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div>
          <div className="doc-section">B. Barang rusak / retur / tester</div>
          <table className="doc-table">
            <thead>
              <tr><th>No</th><th>Tanggal / Jam</th><th>Lokasi</th><th>Nama Barang</th><th>Jenis</th><th>Jumlah</th><th>Satuan</th><th>Oleh</th><th>Keterangan</th></tr>
            </thead>
            <tbody>
              {!waste ? <StateRow cols={9} loading /> : waste.length === 0 ? <StateRow cols={9}>Tidak ada catatan.</StateRow> : waste.map((r, i) => (
                <tr key={r.id}>
                  <td className="no">{i + 1}</td>
                  <td className="c">{fmtStampDoc(r.at)}</td>
                  <td>{locName(r.location_id)}</td>
                  <td>{item(r.item_id)?.name}</td>
                  <td className="c">{TX_LABEL[r.type]}</td>
                  <td className="num">{fmtNum(-Number(r.qty))}</td>
                  <td className="c">{item(r.item_id)?.unit}</td>
                  <td>{r.created_by_name}</td>
                  <td>{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ReportDoc>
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
      .order("created_at", { ascending: true })
      .then(({ data }) => setRows((data as OpnameRow[]) || []));
  }, [from, to, version]);

  return (
    <>
      <ExportBar targetId="rep" filename="berita-acara-opname" />
      <ReportDoc
        id="rep"
        title="Berita Acara Stok Opname"
        minWidth={600}
        meta={[
          ["Periode", periode(from, to)],
          ["Jumlah opname", rows ? `${rows.length} kali` : "…"],
        ]}
        notes={<>Selisih = jumlah fisik − stok sistem. Baris bertanda <b className="flag">*</b> dikoreksi.</>}
      >
        {!rows ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <table className="doc-table"><tbody><StateRow cols={1}>Belum ada opname pada periode ini.</StateRow></tbody></table>
        ) : (
          rows.map((o, n) => (
            <div key={o.id}>
              <div className="doc-section">
                {n + 1}. {locName(o.location_id)} — {fmtStampDoc(o.created_at)} — oleh {o.created_by_name}
              </div>
              {o.note && <div className="text-xs mb-1">Catatan: {o.note}</div>}
              <table className="doc-table">
                <thead>
                  <tr><th>No</th><th>Nama Barang</th><th>Satuan</th><th>Stok Sistem</th><th>Fisik</th><th>Selisih</th><th>Alasan</th></tr>
                </thead>
                <tbody>
                  {o.opname_lines.map((l, i) => {
                    const d = Number(l.actual_qty) - Number(l.system_qty);
                    return (
                      <tr key={l.item_id}>
                        <td className="no">{i + 1}</td>
                        <td>{item(l.item_id)?.name}</td>
                        <td className="c">{item(l.item_id)?.unit}</td>
                        <td className="num">{fmtNum(Number(l.system_qty))}</td>
                        <td className="num">{fmtNum(Number(l.actual_qty))}</td>
                        <td className="num">{d === 0 ? "-" : <span className="flag">{d > 0 ? "+" : ""}{fmtNum(d)}*</span>}</td>
                        <td>{l.reason}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))
        )}
      </ReportDoc>
    </>
  );
}
