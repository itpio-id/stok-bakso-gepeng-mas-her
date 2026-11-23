"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { navFor, Page } from "@/components/Shell";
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
  const { me, locations, version, locName, signOut } = useApp();
  const router = useRouter();
  const { stock } = useStock();
  const low = useLowStock(stock);
  const [counts, setCounts] = useState({ menunggu: 0, kirim: 0, datang: 0 });
  const [reported, setReported] = useState<Set<string>>(new Set());
  const today = me!.today;
  const yesterday = addDays(today, -1);
  const boss = isBoss(me!.role);
  const role = me!.role;

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("orders").select("status,outlet_id,from_id").in("status", ["menunggu", "disetujui", "dikirim"]);
      const c = { menunggu: 0, kirim: 0, datang: 0 };
      const mine = me!.location_id;
      (data || []).forEach((o: { status: string; outlet_id: string; from_id: string }) => {
        const all = !mine; // owner/supervisor melihat semua
        if (o.status === "menunggu" && (all || o.outlet_id === mine)) c.menunggu++;
        if (o.status === "disetujui" && (all || o.from_id === mine)) c.kirim++;
        if (o.status === "dikirim" && (all || o.outlet_id === mine)) c.datang++;
      });
      setCounts(c);
      const { data: dc } = await supabase.from("daily_counts").select("location_id,biz_date").in("biz_date", [today, yesterday]);
      setReported(new Set((dc || []).map((r: { location_id: string; biz_date: string }) => `${r.location_id}:${r.biz_date}`)));
    })();
  }, [version, today, yesterday, me]);

  const outlets = locations.filter((l) => l.kind === "outlet" && (boss || l.id === me!.location_id));
  const missedYesterday = outlets.filter((o) => !reported.has(`${o.id}:${yesterday}`));
  const notYetToday = outlets.filter((o) => !reported.has(`${o.id}:${today}`));

  type M = { href: string; icon: string; label: string; badge?: number; show: boolean };
  const candidates: M[] = [
    { href: "/order/baru/", icon: role === "dapur" ? "🚚" : "🧾", label: role === "dapur" ? "Kirim Barang" : "Buat Order", show: true },
    { href: "/produksi/", icon: "🍲", label: "Produksi", show: boss || role === "dapur" },
    { href: "/sisa/", icon: "📝", label: "Sisa Harian", show: role !== "dapur" },
    { href: "/rusak/", icon: "🗑️", label: "Rusak / Retur", show: true },
    { href: "/opname/", icon: "🔍", label: "Stok Opname", show: boss },
    { href: "/stok/", icon: "📦", label: "Stok", show: !boss },
    { href: "/admin/staf/", icon: "👥", label: "Staf & Akses", show: role === "owner" },
    { href: "/admin/item/", icon: "🥣", label: "Item & Minimum", show: role === "owner" },
  ];
  const navPaths = navFor(role).map((n) => n.href);
  const menu = candidates.filter((m) => m.show && !navPaths.includes(m.href.split("?")[0]));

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
          {role !== "dapur" && <StatCard label={boss ? "Order menunggu ACC" : "Permintaan menunggu ACC"} value={counts.menunggu} href="/order/?f=menunggu" tone={boss && counts.menunggu ? "red" : undefined} />}
          {(boss || role === "dapur" || counts.kirim > 0) && <StatCard label={boss ? "Siap dikirim" : "Perlu Anda kirim"} value={counts.kirim} href="/order/?f=disetujui" tone={!boss && counts.kirim ? "red" : undefined} />}
          {role !== "dapur" && <StatCard label={boss ? "Dalam perjalanan" : "Barang menuju Anda"} value={counts.datang} href="/order/?f=dikirim" />}
          {(boss || role === "dapur") && <StatCard label="Item di bawah minimum" value={low.length} href={boss ? "/laporan/" : "/stok/"} tone={low.length ? "red" : undefined} />}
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

      {/* Menu ikon: hanya yang tidak ada di menu atas/bawah */}
      {menu.length > 0 && (
        <>
          <SectionTitle title="Menu" sub="Fitur lain di luar menu utama" />
          <Card className="py-5">
            <MenuGrid>
              {menu.map((m) => (
                <MenuIcon key={m.href} href={m.href} icon={m.icon} label={m.label} badge={m.badge} />
              ))}
            </MenuGrid>
          </Card>
        </>
      )}

      {/* Stok menipis */}
      {low.length > 0 && (
        <>
          <SectionTitle
            title="Stok di bawah minimum"
            sub="Segera produksi atau order"
            action={
              <Link href={boss ? "/laporan/" : "/stok/"} className="text-sm font-semibold text-brand">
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

      {/* Staf tidak punya halaman akun (nama di header tidak bisa diklik), jadi tombol keluar ada di sini */}
      {role !== "owner" && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={async () => {
              if (!confirm("Keluar dari akun ini?")) return;
              await signOut();
              router.replace("/login/");
            }}
            className="min-h-11 px-5 rounded-full border border-line bg-white text-sm font-semibold text-muted hover:text-brand hover:border-brand cursor-pointer"
          >
            Keluar dari akun
          </button>
        </div>
      )}
    </>
  );
}
