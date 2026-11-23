"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Page } from "@/components/Shell";
import { Alert, Card, Tile } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { addDays, fmtDate, fmtNum } from "@/lib/format";
import { useLowStock, useStock } from "@/lib/hooks";
import { supabase } from "@/lib/supabase";
import { isBoss } from "@/lib/types";

export default function Home() {
  return (
    <Page title="Stok Mas Her">
      <Dashboard />
    </Page>
  );
}

function Dashboard() {
  const { me, locations, version, locName } = useApp();
  const { stock } = useStock();
  const low = useLowStock(stock);
  const [counts, setCounts] = useState({ menunggu: 0, disetujui: 0, dikirim: 0 });
  const [reported, setReported] = useState<Set<string>>(new Set());
  const today = me!.today;
  const yesterday = addDays(today, -1);
  const boss = isBoss(me!.role);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("orders").select("status").in("status", ["menunggu", "disetujui", "dikirim"]);
      const c = { menunggu: 0, disetujui: 0, dikirim: 0 };
      (data || []).forEach((o: { status: keyof typeof c }) => c[o.status]++);
      setCounts(c);
      const { data: dc } = await supabase.from("daily_counts").select("location_id,biz_date").in("biz_date", [today, yesterday]);
      setReported(new Set((dc || []).map((r: { location_id: string; biz_date: string }) => `${r.location_id}:${r.biz_date}`)));
    })();
  }, [version, today, yesterday]);

  const outlets = locations.filter((l) => l.kind === "outlet" && (boss || l.id === me!.location_id));
  const missedYesterday = outlets.filter((o) => !reported.has(`${o.id}:${yesterday}`));
  const notYetToday = outlets.filter((o) => !reported.has(`${o.id}:${today}`));

  return (
    <>
      <div>
        <p className="text-sm text-muted">{fmtDate(today)}</p>
        <h2 className="text-2xl font-black">Halo, {me!.name} 👋</h2>
        {me!.location_id && <p className="text-sm text-muted">Lokasi: {locName(me!.location_id)}</p>}
      </div>

      {/* Peringatan */}
      {missedYesterday.length > 0 && (
        <Alert tone="red">
          <b>Belum lapor sisa kemarin ({fmtDate(yesterday)}):</b> {missedYesterday.map((o) => o.name).join(", ")}.
          {me!.role === "outlet" ? (
            <> Minta owner mengisi dengan tanggal kemarin.</>
          ) : me!.role === "owner" ? (
            <>
              {" "}
              Bisa diisi di <Link href="/sisa/" className="underline font-semibold">Sisa Harian</Link> dengan mengganti tanggal.
            </>
          ) : null}
        </Alert>
      )}
      {me!.role === "outlet" && notYetToday.length > 0 && (
        <Alert tone="yellow">
          ⏰ Jangan lupa isi <Link href="/sisa/" className="underline font-semibold">sisa stok</Link> sebelum tutup (batas jam 04.00).
        </Alert>
      )}
      {boss && counts.menunggu > 0 && (
        <Link href="/order/?f=menunggu" className="block">
          <Alert tone="yellow">
            🧾 <b>{counts.menunggu} order menunggu ACC.</b> Ketuk untuk memeriksa.
          </Alert>
        </Link>
      )}
      {me!.role === "dapur" && counts.disetujui > 0 && (
        <Link href="/order/?f=disetujui" className="block">
          <Alert tone="yellow">
            🚚 <b>{counts.disetujui} order sudah di-ACC, siap dikirim.</b>
          </Alert>
        </Link>
      )}
      {me!.role === "outlet" && counts.dikirim > 0 && (
        <Link href="/order/?f=dikirim" className="block">
          <Alert tone="yellow">
            📦 <b>{counts.dikirim} kiriman dalam perjalanan.</b> Tekan Diterima setelah barang sampai.
          </Alert>
        </Link>
      )}
      {low.length > 0 && (
        <Card className="border-red-300">
          <h3 className="font-bold text-brand mb-2">🔴 Stok di bawah minimum</h3>
          <ul className="text-sm space-y-1">
            {low.map((l) => (
              <li key={`${l.location_id}:${l.item_id}`} className="flex justify-between gap-2">
                <span>
                  {l.item!.name} <span className="text-muted">· {l.loc}</span>
                </span>
                <span className="font-semibold text-brand whitespace-nowrap">
                  {fmtNum(l.qty)} / min {fmtNum(Number(l.min_qty))} {l.item!.unit}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Aksi */}
      <div className="grid grid-cols-2 gap-3">
        {me!.role === "outlet" && (
          <>
            <Tile href="/order/baru/" icon="🧾" label="Buat Order" sub="Minta barang ke dapur" tone="red" />
            <Tile href="/sisa/" icon="📝" label="Sisa Harian" sub="Isi saat tutup" />
            <Tile href="/order/?f=dikirim" icon="📦" label="Terima Barang" sub="Cocokkan kiriman" />
            <Tile href="/rusak/" icon="🗑️" label="Rusak / Retur" sub="Barang terbuang" />
          </>
        )}
        {me!.role === "dapur" && (
          <>
            <Tile href="/produksi/" icon="🍲" label="Input Produksi" sub="Hasil masak hari ini" tone="red" />
            <Tile href="/order/?f=disetujui" icon="🚚" label="Kirim Order" sub="Order yang sudah di-ACC" />
            <Tile href="/stok/" icon="📦" label="Stok Dapur" />
            <Tile href="/rusak/" icon="🗑️" label="Rusak / Retur" />
          </>
        )}
        {boss && (
          <>
            <Tile href="/order/?f=menunggu" icon="✅" label="ACC Order" sub={`${counts.menunggu} menunggu`} tone="red" />
            <Tile href="/stok/" icon="📦" label="Stok Semua Lokasi" />
            <Tile href="/produksi/" icon="🍲" label="Input Produksi" />
            <Tile href="/order/baru/" icon="🧾" label="Buat Order" sub="Untuk order mendesak" />
            <Tile href="/opname/" icon="🔍" label="Stok Opname" sub="Hitung & koreksi" />
            <Tile href="/laporan/" icon="📊" label="Laporan" />
          </>
        )}
      </div>
    </>
  );
}
