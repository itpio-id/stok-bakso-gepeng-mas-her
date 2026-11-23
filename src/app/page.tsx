"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Page } from "@/components/Shell";
import { Alert, Card, MenuGrid, MenuIcon, SectionTitle, StatCard } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { addDays, fmtDate, fmtNum } from "@/lib/format";
import { useLowStock, useStock } from "@/lib/hooks";
import { supabase } from "@/lib/supabase";
import { isBoss } from "@/lib/types";

export default function Home() {
  return (
    <Page title="Beranda" wide>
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
  const role = me!.role;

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
      {/* Kartu sapaan + ringkasan */}
      <section className="rounded-3xl bg-ink text-white overflow-hidden shadow-sm">
        <div className="px-5 pt-5 pb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-white/70">{fmtDate(today)}</p>
            <h2 className="text-2xl font-black text-gold leading-tight">Halo, {me!.name} 👋</h2>
            <p className="text-sm text-white/80">{me!.location_id ? `Lokasi: ${locName(me!.location_id)}` : "Semua lokasi"}</p>
          </div>
          <span className="text-[11px] bg-white/10 rounded-full px-3 py-1 whitespace-nowrap">● Live</span>
        </div>
        <div className="bg-white text-ink grid grid-cols-3 md:grid-flow-col md:auto-cols-fr gap-y-1 md:divide-x divide-line rounded-t-3xl px-2 py-2">
          {boss && <StatCard label="Order menunggu ACC" value={counts.menunggu} href="/order/?f=menunggu" tone={counts.menunggu ? "red" : undefined} />}
          {(boss || role === "dapur") && <StatCard label="Siap dikirim" value={counts.disetujui} href="/order/?f=disetujui" />}
          {(boss || role === "outlet") && <StatCard label="Dalam perjalanan" value={counts.dikirim} href="/order/?f=dikirim" />}
          {role === "outlet" && <StatCard label="Menunggu ACC" value={counts.menunggu} href="/order/?f=menunggu" />}
          {role === "dapur" && <StatCard label="Item di bawah minimum" value={low.length} href="/stok/" tone={low.length ? "red" : undefined} />}
          {boss && <StatCard label="Item di bawah minimum" value={low.length} href="/stok/" tone={low.length ? "red" : undefined} />}
          {role !== "dapur" && (
            <StatCard
              label={boss ? "Outlet belum lapor kemarin" : "Sisa hari ini"}
              value={boss ? missedYesterday.length : notYetToday.length ? "Belum" : "✓"}
              href={boss ? undefined : "/sisa/"}
              tone={(boss ? missedYesterday.length : notYetToday.length) ? "red" : undefined}
            />
          )}
        </div>
      </section>

      {/* Peringatan */}
      {(missedYesterday.length > 0 || (role === "outlet" && notYetToday.length > 0)) && (
        <div className="space-y-2">
          {missedYesterday.length > 0 && (
            <Alert tone="red">
              <b>Belum lapor sisa kemarin ({fmtDate(yesterday)}):</b> {missedYesterday.map((o) => o.name).join(", ")}.
              {role === "outlet" ? (
                <> Minta owner mengisi dengan tanggal kemarin.</>
              ) : role === "owner" ? (
                <>
                  {" "}
                  Bisa diisi di <Link href="/sisa/" className="underline font-semibold">Sisa Harian</Link> dengan mengganti tanggal.
                </>
              ) : null}
            </Alert>
          )}
          {role === "outlet" && notYetToday.length > 0 && (
            <Alert tone="yellow">
              ⏰ Jangan lupa isi <Link href="/sisa/" className="underline font-semibold">sisa stok</Link> sebelum tutup (batas jam 04.00).
            </Alert>
          )}
        </div>
      )}

      {/* Menu ikon */}
      <SectionTitle title="Menu" sub="Pilih pekerjaan yang mau dicatat" />
      <Card className="py-5">
        <MenuGrid>
          {role === "outlet" && (
            <>
              <MenuIcon href="/order/baru/" icon="🧾" label="Buat Order" />
              <MenuIcon href="/order/?f=dikirim" icon="📦" label="Terima Barang" badge={counts.dikirim} />
              <MenuIcon href="/sisa/" icon="📝" label="Sisa Harian" />
              <MenuIcon href="/rusak/" icon="🗑️" label="Rusak / Retur" />
              <MenuIcon href="/stok/" icon="📊" label="Stok Outlet" />
              <MenuIcon href="/order/" icon="🗂️" label="Riwayat Order" />
            </>
          )}
          {role === "dapur" && (
            <>
              <MenuIcon href="/produksi/" icon="🍲" label="Produksi" />
              <MenuIcon href="/order/?f=disetujui" icon="🚚" label="Kirim Order" badge={counts.disetujui} />
              <MenuIcon href="/stok/" icon="📊" label="Stok Dapur" />
              <MenuIcon href="/rusak/" icon="🗑️" label="Rusak / Retur" />
              <MenuIcon href="/order/" icon="🗂️" label="Riwayat Order" />
            </>
          )}
          {boss && (
            <>
              <MenuIcon href="/order/?f=menunggu" icon="✅" label="ACC Order" badge={counts.menunggu} />
              <MenuIcon href="/order/baru/" icon="🧾" label="Buat Order" />
              <MenuIcon href="/produksi/" icon="🍲" label="Produksi" />
              <MenuIcon href="/order/?f=disetujui" icon="🚚" label="Kirim" badge={counts.disetujui} />
              <MenuIcon href="/sisa/" icon="📝" label="Sisa Harian" />
              <MenuIcon href="/rusak/" icon="🗑️" label="Rusak / Retur" />
              <MenuIcon href="/opname/" icon="🔍" label="Opname" />
              <MenuIcon href="/stok/" icon="📊" label="Stok" />
              <MenuIcon href="/laporan/" icon="📈" label="Laporan" />
              {role === "owner" && (
                <>
                  <MenuIcon href="/admin/staf/" icon="👥" label="Staf" />
                  <MenuIcon href="/admin/item/" icon="🥣" label="Item" />
                  <MenuIcon href="/panduan/" icon="📖" label="Panduan" />
                </>
              )}
            </>
          )}
        </MenuGrid>
      </Card>

      {/* Stok menipis */}
      {low.length > 0 && (
        <>
          <SectionTitle
            title="Stok di bawah minimum"
            sub="Segera produksi atau order"
            action={
              <Link href="/stok/" className="text-sm font-semibold text-brand">
                Lihat stok →
              </Link>
            }
          />
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
            {low.map((l) => (
              <div key={`${l.location_id}:${l.item_id}`} className="rounded-2xl bg-white border border-line p-3 flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-red-50 grid place-items-center" aria-hidden>
                  🔴
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-bold leading-tight truncate">{l.item!.name}</div>
                  <div className="text-xs text-muted">{l.loc}</div>
                </div>
                <div className="text-right">
                  <div className="font-black text-brand">{fmtNum(l.qty)}</div>
                  <div className="text-[11px] text-muted">
                    min {fmtNum(Number(l.min_qty))} {l.item!.unit}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
